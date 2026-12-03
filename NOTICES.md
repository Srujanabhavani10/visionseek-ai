# Third-party notices

VisionSeek AI does not vendor dependency source or model weights. Installers keep each package's own licence files. If you redistribute those packages, keep their copyright and licence notices with them.

Licences below were read from the installed package metadata (Python) or the package registry (frontend and models).

## Python packages

| Package | Licence |
| --- | --- |
| fastapi | MIT |
| uvicorn | BSD-3-Clause |
| python-multipart | Apache-2.0 |
| faster-whisper | MIT |
| ctranslate2 | MIT |
| sentence-transformers | Apache-2.0 |
| transformers | Apache-2.0 |
| huggingface-hub | Apache-2.0 |
| tokenizers | Apache-2.0 |
| torch | Apache-2.0, with LLVM-exception, BSD, BSL-1.0, ISC, MIT, and Zlib portions |
| numpy | BSD-3-Clause, with 0BSD, MIT, Zlib, and CC0-1.0 portions |
| pillow | MIT-CMU |
| av | BSD-3-Clause |
| safetensors | Apache-2.0 |
| yt-dlp | Unlicense |

Apache-2.0 software remains under that licence. Its notices and the Apache licence text ship inside those installations.

## Frontend packages

| Package | Licence |
| --- | --- |
| react | MIT |
| react-dom | MIT |
| vite | MIT |
| @vitejs/plugin-react | MIT |
| typescript | Apache-2.0 |

## Models downloaded on first use

| Model | Licence |
| --- | --- |
| OpenAI Whisper base, through the faster-whisper weights | MIT |
| sentence-transformers/all-MiniLM-L6-v2 | Apache-2.0 |
| Salesforce/blip-image-captioning-base | BSD-3-Clause |

Weights are stored in the Hugging Face cache on the machine that runs the server. They are not committed to this repository.

## Tools that are not included

FFmpeg and FFprobe must already be installed. This repository does not copy FFmpeg binaries. A full FFmpeg build can be LGPL or GPL depending on how it was compiled; that licence applies to the FFmpeg install, not to this source tree.

Fraunces and Outfit are loaded from Google Fonts in the browser. Both typefaces are under the SIL Open Font License. The font files are not bundled here.
