// A classroom notebook. Only archive boundaries own word data.
#![forbid(unsafe_code)]

use std::collections::HashSet;
use std::env;
use std::fs::File;
use std::io::{self, BufRead, BufReader, BufWriter, Write};
use std::rc::Rc;

fn first_word(text: &str) -> &str {
    text.split_whitespace().next().unwrap_or("")
}

fn run() -> io::Result<()> {
    let args: Vec<_> = env::args_os().collect();
    let mode = args.get(1).and_then(|s| s.to_str()).unwrap_or("");
    if args.len() != 3 || !matches!(mode, "preview" | "archive" | "intern") {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "usage: history preview|archive|intern NOTES.txt",
        ));
    }
    let mut input = BufReader::new(File::open(&args[2])?);
    let mut out = BufWriter::new(io::stdout().lock());
    let mut text = String::new();
    let mut pool: HashSet<Rc<str>> = HashSet::new();
    let mut history: Vec<Rc<str>> = Vec::new();
    let mut records = 0usize;
    let mut owned = 0usize;

    while input.read_line(&mut text)? != 0 {
        records += 1;
        let word = first_word(&text);
        if mode == "preview" {
            writeln!(out, "{}", word)?;
        } else if let Some(saved) = pool.get(word) {
            // Sharing an existing allocation leaves the original occurrence intact.
            history.push(Rc::clone(saved));
        } else {
            let saved = Rc::<str>::from(word);
            if !word.is_empty() {
                owned += 1;
            }
            if mode == "intern" {
                pool.insert(Rc::clone(&saved));
            }
            history.push(saved);
        }
        text.clear();
    }
    drop(text);
    drop(pool);
    // This output can only come from snapshots that outlived the input buffer.
    for saved in history {
        writeln!(out, "{}", saved)?;
    }
    out.flush()?;
    eprintln!("records={} owned={}", records, owned);
    Ok(())
}

fn main() {
    if let Err(error) = run() {
        eprintln!("{}", error);
        std::process::exit(2);
    }
}
