import React, { useEffect, useId, useRef, useState } from "react";
import { c, copy } from "./town/catalog";
import TranslatedUiTree from "../components/TranslatedUiTree";
import type { LanguageMode } from "../types";
import {
  DEFAULT_CONVERSATION_VOICE,
  CONVERSATION_PRESETS,
  type ConversationVoice,
} from "./conversationVoice";
import {
  conversationSpeechSupported,
  speakConversation,
  stopConversationSpeech,
} from "./conversationSpeech";
import { residentChibiSupported, ResidentChibiSpeaker, speakResidentChibi, unlockResidentChibi, type ChibiProfile } from "./residentChibi";
export default function ConversationVoiceSettings({
  voice = DEFAULT_CONVERSATION_VOICE,
  onChange,
  languageMode,
  subject = "主人公の会話音声",
  residentProfile,
}: {
  subject?: string;
  residentProfile?: ChibiProfile;
  voice?: ConversationVoice;
  onChange: (voice: ConversationVoice) => void;
  languageMode: LanguageMode;
}) {
  const id = useId(),
    L = (ja: string, en: string, hi: string) =>
      copy(c(ja, en, hi), languageMode);
  const [preview, setPreview] = useState(false);
  const previewGeneration = useRef(0);
  const residentPreview = useRef<AbortController|null>(null);
  const residentEngine = useRef<ResidentChibiSpeaker|null>(null);
  const usesChibi = !!residentProfile && voice.engine !== "device";
  const supported = usesChibi ? residentChibiSupported() : conversationSpeechSupported();
  const stopPreview = () => {
    if (residentPreview.current) { residentPreview.current.abort(); residentPreview.current=null; }
    else stopConversationSpeech();
  };
  useEffect(
    () => () => {
      stopPreview();
      residentEngine.current?.dispose();
      residentEngine.current=null;
    },
    [],
  );
  const profileKey = residentProfile ? [residentProfile.voice,residentProfile.tempo,residentProfile.rate].join(':') : '';
  useEffect(()=>{
    if(residentPreview.current){previewGeneration.current++;residentPreview.current.abort();residentPreview.current=null;setPreview(false);}
  },[profileKey,languageMode]);
  const update = (patch: Partial<ConversationVoice>) => {
    previewGeneration.current++;
    stopPreview();
    setPreview(false);
    onChange({ ...voice, ...patch });
  };
  return (
    <TranslatedUiTree mode={languageMode}>
      <fieldset className="rpg-conversation-voice">
        <legend>{subject}</legend>
        <label>
          <input
            type="checkbox"
            checked={voice.enabled}
            onChange={(e) => update({ enabled: e.target.checked })}
          />
          会話を読み上げる
        </label>
        <div
          className="rpg-voice-presets"
          aria-label={L("声のおすすめ", "Voice presets", "こえのおすすめ")}
        >
          {CONVERSATION_PRESETS.map((p) => (
            <button key={p.id} onClick={() => update({ ...p.voice })}>
              {L(p.ja, p.en, p.hi)}
            </button>
          ))}
        </div>
        <p>
          {residentProfile ? L(
            "ChibiTTSの2つの基本音声を使います。選んだ姿や声・性格をもとに、高さ・速さ・話し方で個性を調整できます。",
            "ChibiTTS has two base voices. Your selected appearance or voice and personality shape the pitch, pace and delivery.",
            "チビティーティーエスのふたつのきほんおんせいをつかいます。えらんだすがたやこえ・せいかくをもとに、たかさ・はやさ・はなしかたをちょうせいできます。",
          ) : L(
            "オリジナル音声は、ことばをはっきり発音しながら、ケロケロと跳ねる声で話します。高さ・速さ・抑揚で個性を調整できます。",
            "Original voices combine clear syllables with playful, warbling pitch. Adjust pitch, speed and expression to shape each character.",
            "オリジナルおんせいは、ことばをはっきりはつおんしながら、ケロケロとはねるこえではなします。たかさ・はやさ・よくようでこせいをちょうせいできます。",
          )}
        </p>
        <label>
          {L("音声の種類", "Voice engine", "おんせいのしゅるい")}
          <select value={voice.engine === "auto" ? "original" : voice.engine ?? "original"} onChange={e => update({engine: e.target.value as "auto" | "original" | "device"})}>
            <option value="original">{residentProfile ? L("ChibiTTS（おすすめ）","ChibiTTS (recommended)","チビティーティーエス（おすすめ）") : L("オリジナル音声（おすすめ）", "Original character voice (recommended)", "オリジナルおんせい（おすすめ）")}</option>
            <option value="device">{L("端末の読み上げ", "Device speech", "たんまつのよみあげ")}</option>
          </select>
        </label>
        <label>
          話し方
          <select
            value={voice.style}
            onChange={(e) =>
              update({ style: e.target.value as ConversationVoice["style"] })
            }
          >
            <option value="robot">ロボット</option>
            <option value="smooth">なめらか</option>
            <option value="bouncy">はずむ</option>
            <option value="warm">
              {L("あたたかい", "Warm", "あたたかい")}
            </option>
            <option value="calm">{L("ゆったり", "Relaxed", "ゆったり")}</option>
            <option value="playful">
              {L("おちゃめ", "Playful", "おちゃめ")}
            </option>
          </select>
        </label>
        <label>
          声質
          <select
            value={voice.timbre}
            onChange={(e) => update({ timbre: Number(e.target.value) })}
          >
            {[0, 1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {voice.engine === "device" ? `${L("端末の声", "Device voice", "たんまつのこえ")} ${n + 1}` : [L("まろやか", "Mellow", "まろやか"), L("明るい", "Bright", "あかるい"), L("やわらかい", "Soft", "やわらかい"), L("深い", "Deep", "ふかい")][n]}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={id + "-pitch"}>
          声の高さ <output>{voice.pitch.toFixed(2)}</output>
          <input
            id={id + "-pitch"}
            type="range"
            min="0.5"
            max="2"
            step="0.05"
            value={voice.pitch}
            onChange={(e) => update({ pitch: Number(e.target.value) })}
          />
        </label>
        <label htmlFor={id + "-rate"}>
          話す速さ <output>{voice.rate.toFixed(2)}</output>
          <input
            id={id + "-rate"}
            type="range"
            min="0.6"
            max="1.6"
            step="0.05"
            value={voice.rate}
            onChange={(e) => update({ rate: Number(e.target.value) })}
          />
        </label>
        <label htmlFor={id + "-intonation"}>
          {L("声の抑揚", "Expression", "こえのよくよう")}{" "}
          <output>{Math.round((voice.intonation ?? 0.65) * 100)}%</output>
          <input
            id={id + "-intonation"}
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={voice.intonation ?? 0.65}
            onChange={(e) => update({ intonation: Number(e.target.value) })}
          />
        </label>
        <button
          disabled={!supported}
          onClick={() => {
            const token = ++previewGeneration.current;
            if (preview) {
              stopPreview();
              setPreview(false);
              return;
            }
            setPreview(true);
            if (usesChibi && residentProfile) {
              unlockResidentChibi();
              stopConversationSpeech();
              const controller = new AbortController();
              residentPreview.current = controller;
              residentEngine.current ??= new ResidentChibiSpeaker();
              void speakResidentChibi(residentEngine.current,residentProfile,{text:"こんにちは！ 一緒に釣りに行こう。",hiragana:"こんにちは！ いっしょにつりにいこう。"},controller.signal).finally(()=>{
                if (residentPreview.current===controller)residentPreview.current=null;
                if (token===previewGeneration.current)setPreview(false);
              });
            } else {
              void speakConversation(
                languageMode === "ENGLISH"
                  ? "Hello! Let us go fishing together."
                  : "こんにちは！ いっしょにつりにいこう。",
                { ...voice, enabled: true },
                languageMode,
              ).finally(() => { if (token === previewGeneration.current) setPreview(false); });
            }
          }}
        >
          {preview ? "試聴を止める" : "声を試聴する"}
        </button>
        <p>
          {supported
            ? usesChibi ? L("日本語のChibiTTS音声を使用します。読みが取得できない文は文字のみで表示します。設定は保存・共有されます。", "ChibiTTS speaks Japanese. Text without a readable Japanese line is displayed only. Voice settings are saved and shared.", "にほんごのチビティーティーエスおんせいをつかいます。よみがとれないぶんはもじだけでひょうじします。せっていはほぞん・きょうゆうされます。")
            : L("声設定は保存・共有されます。読みがなのない漢字や英語は端末の音声で読み上げます。", "Voice settings are saved and shared. English and kanji without readings use device speech.", "こえせっていはほぞん・きょうゆうされます。よみがなのないかんじやえいごはたんまつのおんせいでよみあげます。")
            : "この端末は音声読み上げに対応していません。会話は文字で表示します。"}
        </p>
      </fieldset>
    </TranslatedUiTree>
  );
}
