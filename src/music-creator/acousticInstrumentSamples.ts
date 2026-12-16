/** Real instrument recordings from VSCO 2 CE (CC0 1.0); see docs/music-creator-acoustic-instruments.md. */
export interface AcousticInstrumentSample {
  readonly path: string;
  readonly rootMidi: number;
  readonly ja: string;
  readonly en: string;
  readonly hi: string;
  readonly family: 'keys' | 'mallets' | 'strings' | 'bass' | 'winds';
}

export const ACOUSTIC_INSTRUMENT_SAMPLES = {
  acousticPiano: {path: 'sfx/music-creator/instruments/piano.mp3', rootMidi: 60, ja: '生ピアノ', en: 'Upright piano', hi: 'なまピアノ', family: 'keys'},
  acousticOrgan: {path: 'sfx/music-creator/instruments/organ.mp3', rootMidi: 54, ja: 'パイプオルガン', en: 'Pipe organ', hi: 'パイプオルガン', family: 'keys'},
  acousticHarp: {path: 'sfx/music-creator/instruments/harp.mp3', rootMidi: 62, ja: 'ハープ', en: 'Harp', hi: 'ハープ', family: 'strings'},
  acousticViolin: {path: 'sfx/music-creator/instruments/violin.mp3', rootMidi: 60, ja: 'バイオリン', en: 'Violin', hi: 'バイオリン', family: 'strings'},
  acousticPizzicato: {path: 'sfx/music-creator/instruments/pizzicato.mp3', rootMidi: 60, ja: 'バイオリン（ピチカート）', en: 'Pizzicato violin', hi: 'バイオリン（ゆびではじく）', family: 'strings'},
  acousticViola: {path: 'sfx/music-creator/instruments/viola.mp3', rootMidi: 72, ja: 'ビオラ合奏', en: 'Viola section', hi: 'ビオラがっそう', family: 'strings'},
  acousticCello: {path: 'sfx/music-creator/instruments/cello.mp3', rootMidi: 60, ja: 'チェロ合奏', en: 'Cello section', hi: 'チェロがっそう', family: 'strings'},
  acousticContrabass: {path: 'sfx/music-creator/instruments/contrabass.mp3', rootMidi: 40, ja: 'コントラバス（ピチカート）', en: 'Pizzicato double bass', hi: 'コントラバス（ゆびではじく）', family: 'bass'},
  acousticFlute: {path: 'sfx/music-creator/instruments/flute.mp3', rootMidi: 72, ja: 'フルート', en: 'Flute', hi: 'フルート', family: 'winds'},
  acousticPiccolo: {path: 'sfx/music-creator/instruments/piccolo.mp3', rootMidi: 79, ja: 'ピッコロ', en: 'Piccolo', hi: 'ピッコロ', family: 'winds'},
  acousticClarinet: {path: 'sfx/music-creator/instruments/clarinet.mp3', rootMidi: 74, ja: 'クラリネット', en: 'Clarinet', hi: 'クラリネット', family: 'winds'},
  acousticOboe: {path: 'sfx/music-creator/instruments/oboe.mp3', rootMidi: 74, ja: 'オーボエ', en: 'Oboe', hi: 'オーボエ', family: 'winds'},
  acousticBassoon: {path: 'sfx/music-creator/instruments/bassoon.mp3', rootMidi: 60, ja: 'ファゴット', en: 'Bassoon', hi: 'ファゴット', family: 'winds'},
  acousticTrumpet: {path: 'sfx/music-creator/instruments/trumpet.mp3', rootMidi: 74, ja: 'トランペット', en: 'Trumpet', hi: 'トランペット', family: 'winds'},
  acousticHorn: {path: 'sfx/music-creator/instruments/horn.mp3', rootMidi: 60, ja: 'ホルン', en: 'French horn', hi: 'ホルン', family: 'winds'},
  acousticTrombone: {path: 'sfx/music-creator/instruments/trombone.mp3', rootMidi: 60, ja: 'トロンボーン', en: 'Tenor trombone', hi: 'トロンボーン', family: 'winds'},
  acousticTuba: {path: 'sfx/music-creator/instruments/tuba.mp3', rootMidi: 62, ja: 'チューバ', en: 'Tuba', hi: 'チューバ', family: 'winds'},
  acousticMarimba: {path: 'sfx/music-creator/instruments/marimba.mp3', rootMidi: 72, ja: 'マリンバ', en: 'Marimba', hi: 'マリンバ', family: 'mallets'},
  acousticXylophone: {path: 'sfx/music-creator/instruments/xylophone.mp3', rootMidi: 72, ja: '木琴', en: 'Xylophone', hi: 'もっきん', family: 'mallets'},
  acousticGlockenspiel: {path: 'sfx/music-creator/instruments/glockenspiel.mp3', rootMidi: 79, ja: '鉄琴', en: 'Glockenspiel', hi: 'てっきん', family: 'mallets'},
} as const satisfies Readonly<Record<string, AcousticInstrumentSample>>;

export type AcousticInstrumentId = keyof typeof ACOUSTIC_INSTRUMENT_SAMPLES;
