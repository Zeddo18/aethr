# Phase 32C — transcription upload format validation

The transcription endpoint already limits the multipart request body to 8.3 MB, limits the audio file to 8 MB, restricts declared MIME types, and reserves a per-user AI quota before contacting OpenAI.

This phase adds a second, independent format check: the first bytes of the uploaded file must match the declared container type.

| Declared type | Required leading signature |
|---|---|
| WebM | EBML header bytes `1A 45 DF A3` |
| MP4 / M4A | ISO Base Media `ftyp` brand marker at byte offset 4 |
| MPEG audio | ID3 tag or MPEG audio frame sync |
| WAV | RIFF container with WAVE marker |

The check happens after the bounded upload is parsed and before the paid transcription allowance is consumed. A mismatch returns HTTP 400 and does not call the provider.

Automated tests cover supported signatures, MIME spoofing, unsupported formats and truncated headers. A separate route-order regression ensures signature validation precedes quota consumption.

**Limitations:** a header check is not full media decoding, malware scanning, duration measurement or proof that the file is benign. Existing size limits, per-user quotas and provider timeout remain in force. This does not add a global OpenAI budget or rate limit.

No database, production setting, provider credential or live user record is changed.
