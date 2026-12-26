// Safe Rust. Run both the passing suite and the rejected example via test_fieldwork_native.py.
#![forbid(unsafe_code)]

fn first_word(text: &str) -> &str {
    text.split_whitespace().next().unwrap_or("")
}

#[cfg(rejected_borrow)]
fn main() {
    let mut text = String::from("blue leaf");
    let history = first_word(&text);
    text.clear();
    println!("{}", history);
}

#[test]
fn preview_borrows_and_history_survives_reuse() {
    for (raw, expected) in [("blue leaf", "blue"), ("  blå sjö ", "blå"), ("\t \n", ""), ("水 7", "水")] {
        let mut text = String::from(raw);
        let preview = first_word(&text);
        assert_eq!(preview, expected);
        let history = preview.to_owned();
        text.clear();
        text.push_str("replaced");
        assert_eq!(history, expected);
        assert_eq!(first_word(&text), "replaced");
    }
}
