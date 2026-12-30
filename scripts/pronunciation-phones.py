"""Train the small reference phone model using the standard SpeechOcean762 train split."""
import base64
import json
import sys
import time
from pathlib import Path

import numpy as np
import torch
from torch import nn

folder = Path(sys.argv[1])
records = json.loads((folder / "utterances.json").read_text())
frames = np.memmap(folder / "frames.bin", np.float32, mode="c").reshape(-1, 24)
torch.manual_seed(762)
torch.set_num_threads(3)
rng = np.random.default_rng(762)
examples = []
for row in records:
    if row['split'] != 'train':
        continue
    start = row['offset']
    target = sum(row['phones'], [])
    examples.append((torch.from_numpy(frames[start:start+row['count']]), torch.tensor(target)))
assert len(examples) == 2500
examples.sort(key=lambda item: len(item[0]))

# No language model. Each output step is a distribution over blank and 39 ARPAbet phones.
layers = []
for inputs, outputs, kernel, stride in [(24, 64, 5, 2), (64, 72, 5, 2), (72, 72, 5, 1), (72, 72, 3, 1)]:
    layers.extend([nn.Conv1d(inputs, outputs, kernel, stride, kernel//2, bias=False),
                   nn.BatchNorm1d(outputs), nn.ReLU(), nn.Dropout(.15)])
layers.append(nn.Conv1d(72, 40, 1))
network = nn.Sequential(*layers)
optimizer = torch.optim.AdamW(network.parameters(), lr=.003)
criterion = nn.CTCLoss(zero_infinity=True)
# The deployed checkpoint is epoch 16 of a 28-epoch cosine schedule.
epochs = 16
scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, 28, eta_min=.0004)

def export():
    network.eval()
    blocks = []
    for i in range(0, len(network), 4):
        layer = network[i]
        if i+1 < len(network):
            layer = torch.nn.utils.fusion.fuse_conv_bn_eval(layer, network[i+1])
        weights = layer.weight.detach().numpy().transpose(0, 2, 1)
        scale = abs(weights).max(axis=(1, 2))/127
        quantized = np.rint(weights/scale[:, None, None]).astype('i1')
        blocks.append(dict(stride=layer.stride[0], width=layer.kernel_size[0],
                           bias=layer.bias.tolist(), scale=scale.tolist(),
                           data=base64.b64encode(quantized.tobytes()).decode('ascii')))
    (folder / "phones.json").write_text(json.dumps(blocks, separators=(',', ':')))

for epoch in range(epochs):
    network.train()
    losses = []
    start = time.monotonic()
    # Length buckets minimise padding. Shuffle inside each bucket at each epoch.
    batches = []
    for pos in range(0, len(examples), 192):
        ids = rng.permutation(np.arange(pos, min(pos+192, len(examples))))
        batches.extend(ids[i:i+32] for i in range(0, len(ids), 32))
    rng.shuffle(batches)
    for indices in batches:
        x, y = zip(*(examples[i] for i in indices))
        audio = nn.utils.rnn.pad_sequence(x, batch_first=True)
        inputs = torch.tensor([(len(sample)+3)//4 for sample in x])
        lengths = torch.tensor([len(seq) for seq in y])
        # Random spectral masks reduce dependence on any single recording channel.
        for j, k in enumerate(rng.integers(0, 23, len(x))):
            if rng.random() < .55:
                audio[j, :, k:k+2] = 0
        output = network(audio.transpose(1, 2)).permute(2, 0, 1).log_softmax(2)
        loss = criterion(output, torch.cat(y), inputs, lengths)
        optimizer.zero_grad()
        loss.backward()
        torch.nn.utils.clip_grad_norm_(network.parameters(), 5)
        optimizer.step()
        losses.append(loss.item())
    scheduler.step()
    print(f"epoch {epoch+1} CTC {np.mean(losses):.3f} {time.monotonic()-start:.1f}s", flush=True)
    if (epoch+1) % 8 == 0 or epoch+1 == epochs:
        export()
