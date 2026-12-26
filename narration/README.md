# Lesson audio
What the voices read. None of this is shown in the app. The device's own voice reads it; the recordings are the backup for devices without a voice.

- `ar-1.txt`, `ar-2.txt`, `ar-3.txt`: the Arabic script, fully vowelled, one line for each part of each lesson. `{RDC}` is spoken from the table in `make.py`, `<Assign Worksite>` is spoken by the English voice, `|` is a pause
- `en.txt`: English lines that are read differently from the screen. All other English lines are read from the lesson itself
- `arabic.py`: turns vowelled Arabic into exact sounds
- `device.mjs`: makes `src/content/speech.json`, which the device's own voice reads. It runs with every build
- `make.py`: makes the backup recordings, `audio/ar` and `audio/en`, and writes the lengths to `src/content/audio.json`

After changing a lesson, change its line here too, then:

    python3.12 -m venv .venv && .venv/bin/pip install piper-tts numpy
    # voices: ar_JO-clartts-medium and en_US-ljspeech-high (.onnx and .onnx.json) from huggingface.co/rhasspy/piper-voices
    .venv/bin/python narration/make.py <voices folder> audio                  # everything
    .venv/bin/python narration/make.py <voices folder> <test folder> rdc/what # one lesson, to try

Credits: ClArTTS (clartts.com, CC BY 4.0) and LJ Speech (public domain). They are named on the About page.
