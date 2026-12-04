import unittest

from irodori_rf_number_diagnostics import numeric_orthography_review

TEN="ラスト十メートル、加速して！"
HUNDRED="特別メニュー！砂浜百本勝負だ！"
A="vacation-hs_15-attack"
B="vacation-hs_16-skill"

class NumericReview(unittest.TestCase):
    def diagnose(self, row, text, transcript):
        return numeric_orthography_review(row,text,transcript,"original-expected","asr-observed")

    def test_exact_whole_phrase_and_orthography(self):
        for row,text,actual,value,unit,heard in [
            (A,TEN,"ラスト１０メートル、加速して!",10,"メートル","じゅうメートル"),
            (A,TEN,"ラスト10メートル 加速して",10,"メートル","じゅうメートル"),
            (B,HUNDRED,"特別メニュー 砂浜100本勝負だ",100,"本","ひゃっぽん"),
        ]:
            d=self.diagnose(row,text,actual)
            self.assertEqual((d["value"],d["unit"],d["term_to_listen_for"]),(value,unit,heard))
            self.assertEqual((d["existing_expected_reading"],d["observed_asr_reading"]),("original-expected","asr-observed"))
            self.assertNotIn("passed",d)

    def test_mismatch_fails_closed(self):
        for text in ["ラスト1メートル 加速して","ラスト100メートル 加速して","ラスト10本 加速して",
                     "ラスト-10メートル 加速して","ラスト+10メートル 加速して","ラスト1.0メートル 加速して",
                     "ラスト1 0メートル 加速して","ラスト１０メートル 加速して うん","え ラスト10メートル 加速して",
                     "ラスト10メートル 減速して","ラスト10メートル","ラスト１０めーとる，加速して"]:
            self.assertIsNone(self.diagnose(A,TEN,text),text)
        for text in ["特別メニュー 砂浜10本勝負だ","特別メニュー 砂浜100分勝負だ","特別メニュー 砂浜1000本勝負だ",
                     "特別メニュー 砂浜100本勝負だ おお","普通メニュー 砂浜100本勝負だ","特別メニュー 砂浜100本勝負"]:
            self.assertIsNone(self.diagnose(B,HUNDRED,text),text)
        self.assertIsNone(self.diagnose("other",TEN,"ラスト10メートル 加速して"))
        self.assertIsNone(self.diagnose(A,"ラスト五メートル、加速して！","ラスト10メートル 加速して"))

if __name__=="__main__":
    unittest.main()
