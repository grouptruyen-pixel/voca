"""Build Voca's matching JSON and classic JS data, using only Python 3.10+.

Run from any directory: python tools/import-toeic600.py [--check]
The v2 CSV is the intact input; only the two generated files are written.
Each line of word-classes.txt is a group of ten POS codes, manually assigned
using the example and sense, not a lookup keyed by English spelling.
Each line of routes.txt is a route label followed by ten ordered loci. Route
one keeps the PDF locations; the later routes are suggestions, not source data.
"""
import argparse
import collections
import csv
import hashlib
import json
import pathlib
import re
import sys
from urllib.parse import urlparse

TOOLS = pathlib.Path(__file__).resolve().parent
DATA = TOOLS.parent / "data"
SOURCE = DATA / "Worlds600-IPA-meo-nho-v2.csv"
SHA256 = "75c68c4a41a6e246d1830268c2b82733d5cedb69b2e1dde1e7a7933219c7e24b"
CLASSES = {
    "N": "Danh từ", "V": "Động từ", "A": "Tính từ", "W": "Trạng từ",
    "P": "Giới từ", "B": "Cụm động từ", "X": "Cụm tính từ",
    "Y": "Cụm giới từ", "Z": "Cụm trạng từ",
}
# A combined code denotes two uses in a gloss. The first is used in the example.
# Provide context for synthetic speech of ambiguous forms. It cannot guarantee
# the engine's delivery; dictionary links are separate from device speech.
SPEECH = {
    4: "accessible to somebody", 16: "my address", 17: "an address",
    48: "the approximate cost", 56: "a business associate",
    103: "close cooperation", 104: "close the door",
    128: "a concert", 131: "to conduct a survey", 134: "a conflict",
    140: "to construct", 145: "a contract", 151: "to coordinate",
    165: "to decrease", 185: "a discount", 222: "the main entrance", 229: "to estimate",
    270: "frequent buses", 280: "to graduate", 302: "to implement",
    311: "to increase", 327: "interior, exterior", 328: "an intern",
    346: "to lead the team", 367: "the merchandise",
    383: "notify somebody of something", 412: "to permit",
    429: "to present the report", 439: "the proceeds", 441: "to produce",
    444: "the progress", 445: "a project", 482: "to record",
    487: "to refund", 517: "the research", 550: "to separate", 591: "a survey",
}
# Clarify ambiguous notes using the two transcriptions already in the CSV.
# These refer to the selected samples, not to all possible pronunciations.
NOTES = {
    10: "Nhấn âm đầu. Giữ /j/ sau /k/. Phần cuối đọc nhẹ, với /ə/ chứ không phải /eɪ/.",
    23: "Mẫu Mỹ nhấn âm sau, mẫu Anh nhấn âm đầu. Giữ /d/ ngay sau /æ/ và /s/ ở cuối; phân biệt với averse.",
    69: "Nhấn âm đầu. Cả hai mẫu ở đây đều có âm cuối /ɡɪn/, không đọc như gain /ɡeɪn/ đứng riêng.",
    262: "Một âm tiết: mẫu Mỹ /fɝːm/, mẫu Anh /fɜːm/. Giữ /m/ cuối. Danh từ ở đây nghĩa là công ty.",
    294: "Mẫu Mỹ nhấn chính vào head, mẫu Anh nhấn chính vào quarters. Giữ /kw/ và /z/ cuối từ.",
    507: "Nhấn âm sau: /per/ theo mẫu Mỹ, /peə(r)/ theo mẫu Anh. Không tách re + pair để đoán nghĩa.",
    517: "Danh từ research ở đây có hai mẫu: Mỹ nhấn âm đầu /riː/, Anh nhấn âm sau /sɜːtʃ/. Giữ /tʃ/ cuối.",
    520: "Mẫu Mỹ nhấn âm đầu /riː/ và có /s/ ở giữa. Mẫu Anh nhấn âm sau /zɔːs/ với /z/ ở giữa. Cả hai kết thúc bằng /s/.",
    599: "Mẫu Mỹ nhấn chính vào /rer/ và nhấn phụ ở âm đầu. Mẫu Anh nhấn chính ở âm đầu.",
}
PAIRS = {
    "address": ["016", "017"], "anticipate": ["040", "058"],
    "break": ["077", "078"], "close": ["103", "104"],
    "commercial": ["111", "112"],
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def links(cell):
    values = cell.splitlines()
    for value in values:
        url = urlparse(value)
        require(url.scheme == "https" and url.netloc in (
            "dictionary.cambridge.org", "www.oxfordlearnersdictionaries.com"
        ) and not re.search(r"\s", value), f"Invalid dictionary reference: {value}")
    return values


def build():
    require(hashlib.sha256(SOURCE.read_bytes()).hexdigest() == SHA256, "Unexpected v2 CSV: review IDs and senses before rebuilding")
    with SOURCE.open(encoding="utf-8-sig", newline="") as file:
        rows = list(csv.DictReader(file))
    tags = [s.split() for s in (TOOLS / "word-classes.txt").read_text(encoding="utf-8").splitlines()]
    routes = [s.split("|") for s in (TOOLS / "routes.txt").read_text(encoding="utf-8").splitlines()]
    require(len(rows) == 600 and len(tags) == len(routes) == 60, "Expected 60 groups of ten")
    require(all(len(row) == 10 for row in tags), "Expected ten POS tags per group")
    require(len({row[0] for row in routes}) == 60, "Duplicate route")
    require(all(len(row) == 11 and all(row) and len(set(row[1:])) == 10 for row in routes), "Invalid route")
    output = []
    keys = collections.defaultdict(list)
    for num, row in enumerate(rows, 1):
        group, point0 = divmod(num - 1, 10)
        point = point0 + 1
        ident = str(num).zfill(3)
        word = row["Từ / cụm từ"]
        require((int(row["Mốc"]), int(row["Nhóm 10 từ"]), int(row["Điểm trong nhóm"])) ==
                (num, group + 1, point), f"Noncanonical ordering at {ident}")
        keys[word.casefold()].append(ident)
        tag = tags[group][point0]
        pos = " / ".join(CLASSES[part] for part in tag)
        source, = links(row["Mở nguồn nghe từ chính"])
        homophones = links(row["Nguồn đồng âm"])
        homophone = row["Đồng âm tiếng Anh — tùy chọn"]
        require(bool(homophone) == bool(homophones), f"Missing homophone reference at {ident}")
        # The CSV sometimes labels a *single US* transcription UK/US, even
        # when the two headword recordings differ. Do not teach it as UK IPA.
        us, uk = row["IPA Mỹ — mẫu học"], row["IPA Anh — tham khảo"]
        hint = homophone.replace("UK/US:", "Mẫu Mỹ:") if us != uk else homophone
        item = {
            "id": ident, "word": word, "pos": pos, "meaning": row["Nghĩa đang học"],
            "ipaUS": us, "ipaUK": uk, "cue": row["Móc nhớ"], "scene": row["Cảnh đặt tại một điểm"],
            "example": row["Ví dụ tiếng Anh"], "exampleVi": row["Nghĩa câu ví dụ"],
            "source": source, "locus": routes[group][point], "group": group + 1,
            "point": point, "route": routes[group][0], "locusSuggested": group > 0,
            "notes": NOTES.get(num, row["Lưu ý phát âm"]), "notesOriginal": row["Lưu ý phát âm"], "homophone": hint, "method": row["Cách nhớ chính"],
            "ipaScope": row["Phạm vi IPA"], "reviewNote": row["Ghi chú rà soát"],
            "ipaOriginal": row["IPA gốc"], "homophoneSource": homophones[0] if homophones else "",
            "homophoneSources": homophones, "ipaSources": links(row["Nguồn IPA / thành phần"]),
            "homophoneOriginal": homophone, "speech": SPEECH.get(num, word.lower()),
            "posExample": CLASSES[tag[0]],
        }
        for field in ("id", "word", "meaning", "pos", "ipaUS", "ipaUK", "cue", "scene", "example",
                      "exampleVi", "source", "locus", "method", "speech", "notes", "ipaSources"):
            require(item[field], f"Missing {field} at {ident}")
        require(not re.search(r"\b(sb|sth)\b|/", item["speech"]), f"Unchecked speech at {ident}")
        output.append(item)
    require({k:v for k,v in keys.items() if len(v)>1} == PAIRS, "Spelling groups altered")
    require(len(set(w["scene"] for w in output)) == 600, "Duplicate scene")
    require(sum(bool(w["homophone"]) for w in output) == 25, "Homophone rows missing")
    require(len({(w["route"],w["locus"]) for w in output}) == 600, "Nonunique loci")
    require(output[102]["ipaUS"] == "/kloʊs/" and output[103]["ipaUS"] == "/kloʊz/", "Close senses mismatched")
    for code, ids in {"N": [16,17,56,69,78,112,185,222,262,294,328,367,439,444,445,517,520,591],
                      "V": [40,58,77,104,165,229,280,302,311,346,412,429,441,482,487,507,550],
                      "A": [10,23,48,103,111,270,304], "W": [599]}.items():
        require(all(output[n-1]["posExample"] == CLASSES[code] for n in ids), f"POS regression: {code}")
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify the existing browser data without writing")
    args = parser.parse_args()
    output = build()
    data = json.dumps(output, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    payloads = {"toeic600.json": data + "\n", "toeic600.js": "window.VOCA_WORDS=" + data + ";\n"}
    for name, body in payloads.items():
        dest = DATA / name
        if args.check:
            require(dest.read_text(encoding="utf-8") == body, f"Stale build: {name}")
        else:
            dest.write_bytes(body.encode("utf-8"))
    print("600 cards / 595 spellings / 60 routes / 25 homophone records / 5 repeated spellings")
    print("Both files match the v2 source and local metadata." if args.check else "Generated JSON + JS.")


if __name__ == "__main__":
    main()
