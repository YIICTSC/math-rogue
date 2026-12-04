"""Shadow labels for two exact RF lines; never an acceptance or reading override."""
import re
import unicodedata

NUMERIC_REVIEW = {
    "vacation-hs_15-attack": (
        "ラスト十メートル、加速して！",
        r"ラスト[ ]*10[ ]*メートル[ ,、]*加速して[!！。]?",
        10,
        "メートル",
        "らすとじゅうめーとるかそくして",
        "じゅうメートル",
    ),
    "vacation-hs_16-skill": (
        "特別メニュー！砂浜百本勝負だ！",
        r"特別メニュー[ !！、,。]*砂浜[ ]*100[ ]*本勝負だ[!！。]?",
        100,
        "本",
        "とくべつめにゅーすなはまひゃっぽんしょうぶだ",
        "ひゃっぽん",
    ),
}

def numeric_orthography_review(line_id, text, transcript, expected_reading, asr_reading):
    # No digit→kana rewrite. Preserve signs, decimals, units and surrounding words
    # until the whole sentence matches a whitelisted orthography.
    rule = NUMERIC_REVIEW.get(line_id)
    if rule is None:
        return None
    expected_text, pattern, value, unit, context_reading, spoken_term = rule
    if text != expected_text or not re.fullmatch(pattern, unicodedata.normalize("NFKC", transcript).strip()):
        return None
    return {
        "kind": "numeric_orthography_review_only",
        "value": value,
        "unit": unit,
        "existing_expected_reading": expected_reading,
        "observed_asr_reading": asr_reading,
        "context_reading_to_listen_for": context_reading,
        "term_to_listen_for": spoken_term,
    }
