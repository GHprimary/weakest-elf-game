#!/usr/bin/env python3
# Pre-generates the narrator clips (public/narr/*.mp3 + manifest.json) with Piper (offline neural TTS).
# Voice: en_GB-northern_english_male-medium (stock Piper voice, MIT/CC licence per rhasspy/piper-voices). Run with the venv that has piper-tts:
#   /workspace/piper-venv/bin/python tools/gen-narrator.py [voice.onnx] [only-key ...]
import json,os,subprocess,sys,wave,tempfile
from piper import PiperVoice, SynthesisConfig
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'..','public','narr');os.makedirs(OUT,exist_ok=True)
VOICE=sys.argv[1] if len(sys.argv)>1 else '/workspace/piper-voices/en_GB-northern_english_male-medium.onnx'
ONLY=set(sys.argv[2:])
LEN=float(os.environ.get('NARR_LEN','0.93'));NS=float(os.environ.get('NARR_NS','0.8'));NW=float(os.environ.get('NARR_NW','0.9'));PITCH=float(os.environ.get('NARR_PITCH','1.05'))
lines=json.load(open(os.path.join(HERE,'narrator-lines.json')))
v=PiperVoice.load(VOICE);cfg=SynthesisConfig(length_scale=LEN,noise_scale=NS,noise_w_scale=NW)
man=json.load(open(os.path.join(OUT,'manifest.json'))) if os.path.exists(os.path.join(OUT,'manifest.json')) else {}
for k,t in lines.items():
    if ONLY and k not in ONLY: continue
    tmp=tempfile.mktemp(suffix='.wav')
    with wave.open(tmp,'wb') as w: v.synthesize_wav(t,w,syn_config=cfg)
    sr=22050
    try:
        sr=wave.open(tmp).getframerate()
    except Exception: pass
    # warm host sound: +5% pitch (tempo kept), gentle low-mid warmth + presence, light compression, trim silence, loudness-normalise
    flt=(f"asetrate={int(sr*PITCH)},aresample=24000,atempo={1/PITCH:.4f},"
         "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,"
         "equalizer=f=180:t=q:w=1.0:g=2.5,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,"
         "loudnorm=I=-16:TP=-1.5:LRA=7,apad=pad_dur=0.08")
    mp3=os.path.join(OUT,k+'.mp3')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',tmp,'-af',flt,'-ac','1','-ar','24000','-b:a','72k',mp3],check=True)
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',mp3]).decode().strip())
    man[k]={'file':k+'.mp3','dur':round(d,2),'text':t.replace('...','…')}
    os.remove(tmp);print(k,round(d,2))
json.dump(man,open(os.path.join(OUT,'manifest.json'),'w'),indent=1,ensure_ascii=False)
