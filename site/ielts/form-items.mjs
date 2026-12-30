// Only the displayed letter is graded for labelled choices. Word limits are
// enforced by listing complete accepted strings (including spelling variants).
export function fill(prompt, answer, why, limit = 'ONE WORD') {
  return {prompt: prompt + ' (' + limit + ')', answer: [].concat(answer), why}
}

export function choose(prompt, letter, why, ...labels) {
  const options = labels.map((label, i) => String.fromCharCode(65 + i) + ' ' + label)
  return {prompt: prompt + ' Choose one letter.', answer: [letter], why, options}
}

export function fact(prompt, answer, why) {
  return {prompt: 'According to the text, ' + prompt, answer: [answer], why, options: ['TRUE', 'FALSE', 'NOT GIVEN']}
}

export function view(prompt, answer, why) {
  return {prompt: 'Does this agree with the writer’s view? ' + prompt, answer: [answer], why, options: ['YES', 'NO', 'NOT GIVEN']}
}
