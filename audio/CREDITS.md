# Ghi công âm thanh tổng hợp của Voca

Hai nút nghe khác nhau: **Nghe từ** dùng phát âm Anh–Mỹ theo từ loại và IPA đã công bố; **Nghe cách nhớ** đọc hướng dẫn bằng tiếng Việt. Móc liên tưởng tiếng Việt không phải cách đọc của từ tiếng Anh. Đây là giọng máy tổng hợp ngoại tuyến, không phải thu âm từ điển hoặc giọng đọc của giáo viên.

## Giọng Anh–Mỹ

Piper `en_US-joe-medium`, tại bản sửa đổi `58a8b9408e89ae616f72cdef2df05ebce43aa58d`.

- [Model card Joe](https://huggingface.co/rhasspy/piper-voices/blob/58a8b9408e89ae616f72cdef2df05ebce43aa58d/en/en_US/joe/medium/MODEL_CARD).
- Dữ liệu Joe của [Nabu Casa / Open Home Foundation Voice Datasets](https://github.com/OHF-Voice/voice-datasets) được cung cấp theo [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Mô hình Joe được tinh chỉnh từ [nl_BE-rdh](https://huggingface.co/rhasspy/piper-voices/blob/58a8b9408e89ae616f72cdef2df05ebce43aa58d/nl/nl_BE/rdh/medium/MODEL_CARD), cũng công bố CC0.

## Giọng tiếng Việt

Piper `vi_VN-vais1000-medium`, cùng bản sửa đổi cố định như trên ([model card](https://huggingface.co/rhasspy/piper-voices/blob/58a8b9408e89ae616f72cdef2df05ebce43aa58d/vi/vi_VN/vais1000/medium/MODEL_CARD)).

- [VAIS 1000 Vietnamese Speech Synthesis Corpus](https://ieee-dataport.org/documents/vais-1000-vietnamese-speech-synthesis-corpus), dữ liệu giọng của VAIS theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Mô hình gốc [hifi_tts_92](https://huggingface.co/rhasspy/piper-voices/blob/58a8b9408e89ae616f72cdef2df05ebce43aa58d/en/en_US/hifi-tts/medium/MODEL_CARD): [Hi-Fi Multi-Speaker English TTS Dataset](https://www.openslr.org/109/), E. Bakhturina, V. Lavrukhin, B. Ginsburg và Y. Zhang; người đọc số 92 là Cori Samuel. Dữ liệu theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Đoạn tiếng Việt được tạo mới cho văn bản Voca, xử lý khoảng lặng, chuẩn hóa mức âm và mã hóa MP3. Ghi công này không ngụ ý các tác giả, bộ dữ liệu hay người đọc gốc bảo trợ Voca.

Tạo và xử lý cục bộ bằng [Piper 1.9.2](https://github.com/OHF-Voice/piper1-gpl), ONNX Runtime và FFmpeg. Đối chiếu [hướng dẫn sử dụng thương mại của Piper](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md). Gói trang chỉ chứa MP3 đã tổng hợp và ghi công, không phân phối máy tạo giọng hay trọng số mô hình; không dùng bản ghi từ điển, Microsoft, Apple hoặc dịch vụ giọng từ xa.
