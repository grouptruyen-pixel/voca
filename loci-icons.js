/* Original, reusable motion stickers. Drawings are foreground only, never edits to the posters. */
(() => {
 'use strict';
 const ink='#263e44',gold='#f8c667',teal='#4fa892',red='#ec7c63',plum='#a381a7',blue='#84bfcd',paper='#ffefcd';
 const rect=(x,y,w,h,c,r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
 const circ=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const p=(d,c='none')=>`<path d="${d}" fill="${c}"/>`;
 const nol=(node)=>`<g stroke="none">${node}</g>`;
 const P={
  coin:()=>circ(50,49,34,gold)+circ(50,49,24,'#ffe1a1')+p('M54 29L42 50h11l-7 17'),
  box:()=>p('M13 31l37-15 37 15v42L51 88 13 72Z',gold)+p('M13 31l38 15 36-15M51 46v40M34 23l36 16v20'),
  tag:()=>p('M15 36l20-20h46v65H15Z',paper)+circ(35,35,6,teal)+p('M25 53h46M25 66h32'),
  fee:()=>p('M12 27h76v46H12z',gold)+p('M25 73v14m50-14v14')+circ(49,49,14,paper)+p('M47 40h8m-11 9h9m-11 9h12'),
  jackfruit:()=>p('M27 20Q49 6 64 21q17 2 20 26q7 23-15 35Q46 95 24 76Q4 64 15 40Z','#c2ba54')+p('M45 16l4-9 10 1 3 10','#738649')+p('M26 37l5-5 5 6m4-9l5-5 5 5m4 7l5-6 5 5m4 9l6-5 3 7m-48 7l5-5 6 6m5-10l5-5 5 5m5 9l5-5 5 6m-50 4l6-4 5 8m10-5l5-5 6 6m7 2l4-5 6 5m-42 9l5-6 5 6m8-2l5-5 5 5','#d9cf68'),
  fruit:()=>p('M50 30Q23 9 16 39Q9 57 25 78Q35 91 49 79Q62 89 78 75Q91 58 83 39Q74 14 50 30Z',red)+p('M50 29q-4-13 8-22m-5 16q14-16 28-5q-4 13-28 5',teal),
  heart:()=>p('M50 82Q9 60 11 35Q15 12 35 17q9 3 15 14q11-17 25-14q15 6 14 22q-1 23-39 43Z',red),
  person:()=>p('M23 55Q47 40 70 54l10 26H19Z',teal)+circ(51,31,18,'#efb288')+p('M33 32Q26 9 47 11Q68 8 71 31Q58 28 52 22Q43 31 33 32Z',ink)+nol(circ(44,34,2,ink)+circ(57,34,2,ink))+p('M44 42q9 7 15-2'),
  animal:()=>p('M19 37L19 12l24 16 17-1 22-15-2 26Q93 51 80 69L50 86 20 69Q8 56 19 37Z',plum)+p('M20 52q20-12 30 10q13-20 29-11q-3 23-29 28Q24 71 20 52Z',paper)+nol(circ(33,45,3,ink)+circ(67,45,3,ink))+p('M46 60h8l-4 6Z',ink),
  robot:()=>rect(18,25,64,56,teal,11)+p('M50 25V12')+circ(50,9,5,red)+circ(36,48,8,paper)+circ(65,48,8,paper)+p('M38 68h25m-44-20H9m73 0h9'),
  tool:()=>p('M63 18q19-12 28 5l-14 8 4 9 16-2q-7 19-27 15L33 90Q18 97 12 83Q8 76 19 66l36-32q-1-10 8-16Z',blue)+p('M24 79l39-38'),
  key:()=>circ(30,40,19,gold)+circ(30,40,7,paper)+p('M49 38l39 22-8 15-8-4-6 9-9-5 5-9-20-12Z',gold),
  lock:()=>p('M30 42V30q1-18 20-18q21 1 20 19v11')+rect(23,39,54,45,gold,10)+circ(50,56,6,ink)+p('M50 61v10'),
  pen:()=>p('M14 85l13-28 49-46q10-4 17 7q4 8-3 14L42 80Z',red)+p('M28 59l13 17M69 18l16 13M14 85l13-4-8-8Z',gold),
  book:()=>p('M12 26Q31 15 50 29Q71 14 88 26v51Q69 66 50 82Q32 65 12 76Z',paper)+p('M50 29v52M21 37q12-4 22 4m-22 9q12-3 22 4m15-12q12-8 22-5m-21 17q11-7 21-5'),
  envelop:()=>rect(10,27,80,51,gold,7)+p('M12 34l38 25 38-25M12 74l25-25m51 25L64 49'),
  clock:()=>circ(50,50,36,blue)+circ(50,50,28,paper)+p('M50 30v20l16 7M25 50h5m40 0h5m-25 20v5'),
  calendar:()=>rect(17,21,66,62,paper,9)+rect(18,23,64,16,red,4)+p('M35 14v15m30-15v15m-37 20h45m-45 12h45m-45 12h30M43 48v24m16-24v24'),
  jar:()=>p('M29 20h43l-7 13q22 12 19 36Q78 89 50 90Q22 92 16 70Q12 45 35 34Z',teal)+p('M31 51q15 16 39 0M24 67q24 16 51 0'),
  cup:()=>p('M70 34q32-3 20 19q-6 12-21 9')+p('M17 29h57v35Q70 84 44 83Q18 82 17 64Z',blue)+p('M28 42v20m-5 28h48'),
  car:()=>p('M12 57l5-20h16l13-16h21l13 16 9 6v27H12Z',red)+p('M36 36l12-12h19l10 13Z',blue)+circ(29,72,10,ink)+circ(73,72,10,ink),
  boat:()=>p('M13 63h74L73 82H27Z',teal)+p('M51 18v45M50 20l-28 33h28Z',paper)+p('M53 27l19 26H53Z',red)+p('M18 89q15-7 29 0q17 7 35 0'),
  plane:()=>p('M9 37L92 14L76 84L53 57L38 75l-3-27Z',paper)+p('M35 48L86 19 53 57M36 49l13 7'),
  house:()=>p('M21 46L50 18l30 28v37H20Z',gold)+p('M11 47L50 12l39 34M42 82V56h18v26M27 48h12v13H27Z',blue),
  door:()=>rect(28,12,46,74,teal,4)+p('M24 87h56M36 17v64')+circ(62,50,4,gold),
  chair:()=>p('M31 13h39v37H31Z',teal)+rect(25,49,52,15,gold,4)+p('M30 63v23m41-23v23'),
  plant:()=>p('M28 64h45l-9 22H37Z',red)+p('M50 64V22M51 41q6-26 30-22Q79 45 51 47m-3 5q-27 0-27-28q17 0 27 20',teal),
  flower:()=>p('M50 49v36m0-5q-17-20-31-5q15 13 31 9m0-9q16-16 30-9q-5 17-30 19',teal)+p('M50 41Q23 44 25 28Q26 16 41 21Q40 5 50 8Q61 8 62 22Q80 16 81 33Q78 47 50 41Z',red)+circ(51,30,8,gold),
  water:()=>p('M50 13Q75 39 78 57Q83 85 51 89Q21 89 21 66Q20 53 50 13Z',blue)+p('M32 65q2 10 10 13'),
  fire:()=>p('M47 12Q54 40 67 37Q76 43 78 66Q77 90 49 89Q24 89 20 68Q16 53 37 41Q43 27 47 12Z',red)+p('M48 50q16 16 14 25q-3 10-13 10q-12-1-14-10q-2-9 13-25Z',gold),
  light:()=>p('M27 43q-2-27 23-32q26 3 24 25q-1 15-12 26v10H37v-9q-10-9-10-20Z',gold)+rect(38,71,24,14,blue,4)+p('M12 31h10m55 0h10M50 22V8M32 49q4 0 6 6'),
  lens:()=>circ(42,40,25,blue)+circ(42,40,17,'#d8f2e3')+p('M60 59l24 24-7 7-25-24Z',plum),
  camera:()=>rect(14,27,72,53,plum,7)+rect(27,16,24,13,gold,3)+circ(55,52,16,blue)+circ(55,52,8,ink),
  mic:()=>rect(38,10,25,46,plum,12)+p('M31 42q-1 22 19 22q21 1 20-23M50 65v20M32 86h37M41 26h18m-17 8h17'),
  bell:()=>p('M20 66q10-9 12-24q0-21 18-22q23 0 22 22q1 14 11 24Z',gold)+circ(50,74,7,red)+p('M46 20v-8m4 6h6M18 35l-5-7m71 7l5-7'),
  ribbon:()=>p('M16 69q12-44 30-34q25 14 37-22l4 22Q65 78 42 59q-7-8-10 17Z',red),
  flag:()=>p('M27 83V13M29 17q20-12 50 2v32q-26-10-50-1Z',red)+p('M17 84h33'),
  shield:()=>p('M21 24q15-2 29-12q15 10 30 12v28Q78 76 50 88Q22 78 21 52Z',teal)+p('M35 50l11 12 20-24'),
  award:()=>p('M24 18h51v20Q73 62 50 64Q27 63 24 40Z',gold)+p('M24 25h-9v17q4 10 15 10m45-27h10v17q-4 10-15 10M50 65v17M31 84h38'),
  clothes:()=>p('M13 37l24-18q13 16 26 0l24 18-13 16-10-7v35H35V47l-10 7Z',plum)+p('M41 34l8 7 9-7'),
  food:()=>p('M13 55Q17 75 50 82Q84 76 89 55Z',teal)+p('M25 51q7-17 16-8q8-22 21-12q7 1 12 20Z',gold)+p('M15 55h72'),
  bread:()=>p('M21 38q-9-27 29-27q38 0 30 27l-10 10v35H30V48Z',gold)+p('M30 35q2-10 19-12q21 1 23 12M41 50l4-4m8 13l4-4m-15 13l4-4'),
  shirt:()=>p('M18 26l20-13q13 18 26 0l20 13-7 23l-13-9v43H36V40l-13 9Z',blue),
  ball:()=>circ(50,50,33,red)+p('M17 49h66M50 17q30 33 0 66q-31-33 0-66'),
  ladder:()=>p('M29 89l9-78m26 78l-8-78M35 26h25M34 41h27M31 57h32M30 71h34'),
  screen:()=>rect(12,18,76,56,blue,6)+rect(19,24,62,42,paper,4)+p('M50 74v12m-18 1h35M27 54l12-13 9 8 19-12'),
  chart:()=>p('M21 16v65h64M31 63l18-18 15 4 17-20M71 30l10-2v12')+p('M34 77V65M52 77V54m18 23V60',teal),
  lever:()=>rect(21,68,58,16,teal,5)+p('M49 67L63 23')+circ(65,18,10,red),
  bridge:()=>p('M10 68h80M19 66v-11q4-34 31-34q29 0 31 34v11M38 25v42m25-42v42M18 53h63',gold),
  rope:()=>p('M11 65q15-25 34-7q22 21 37-2q16-27-7-37q-23-7-30 10q-4 12 6 20'),
  battery:()=>rect(30,19,39,66,teal,6)+rect(43,10,13,10,gold,3)+p('M51 34L40 52h12l-4 16l15-23H51Z',paper),
  money:()=>rect(14,27,72,46,'#a6c788',7)+circ(50,50,13,paper)+p('M32 38l-6 6m46 12l6 6M48 45h8m-10 7h8'),
  brush:()=>p('M43 42l31-32q10-4 15 6q2 6-4 12L56 52Z',blue)+p('M42 42Q26 41 24 58Q18 70 10 77Q31 84 46 70Q61 59 55 51Z',red)+p('M48 42l10 9'),
  plug:()=>p('M36 19v22m27-22v22M24 40h53v9q-4 18-26 21v17')+rect(30,36,43,14,gold,5),
  note:()=>p('M40 16v50q-14-7-21 1q-11 16 6 20q16 5 20-14V32l32-7v29q-15-7-23 3q-9 15 6 20q17 5 21-12V9Z',plum),
  hands:()=>p('M16 55q12-13 22-18l8 6 6-6 31 8 9 15-14 13-15-4-17 5-15-9-16 6Z','#efb288')+p('M36 54l11-12 18 12M51 64l11-7'),
  gear:()=>p('M42 12h16v11l11 5 8-8 12 12-7 8 5 11h10v13H85l-6 11 8 7-12 12-8-8-10 4v9H41v-11l-11-5-8 8-12-12 8-7-5-11H3V48h11l5-11-8-7 12-12 8 8 11-4Z',blue)+circ(51,55,17,paper),
  path:()=>p('M13 78Q24 25 43 59T71 38L88 16M72 20l16-4-2 16'),
  cube:()=>p('M16 31l34-17 33 17v40L50 88 16 70Z',teal)+p('M16 31l34 17 33-17M50 48v39'),
  generic:()=>p('M18 32l32-17 32 17v39L50 88 18 70Z',teal)+p('M18 32l32 17 32-17M50 49v37')+circ(50,56,9,paper),
 };
 const rules=[
 ['jackfruit',/quả mít|trái mít|mít lớn|mít nhỏ/],['plane',/máy bay giấy|phi cơ|máy bay/],
 ['fee',/bảng phí|phí vào|biển phí/],['coin',/đồng xu|\bxu\b|xu góp/],['money',/tiền|ngân khoản|ví|ngân sách/],
 ['envelop',/phong bì|lá thư|thư gửi/],['calendar',/cuốn lịch|lịch|cuộc hẹn/],['clock',/giờ|đồng hồ|hẹn giờ/],
 ['lock',/ổ khóa|khóa hộp|két|mật khẩu/],['key',/chìa/],['battery',/pin|ắc quy/],
 ['bread',/bánh mì|ổ bánh/],['food',/bát|nồi|thìa|muỗng|đĩa|khay|pizza|bánh|kem|dĩa|quầy ăn/],
 ['robot',/rô-bốt|rô bốt|robot/],['mic',/micro|loa|mê-ga-phôn/],['bell',/chuông|còi/],
 ['water',/vòi|nước|giọt|mưa|sóng/],['jar',/bình|lọ|chai|chậu|ly|cốc|túi/],
 ['shirt',/áo|váy|đồng phục/],['clothes',/mũ|giày|khăn|vải|len|ren/],['brush',/chổi|cọ|con lăn|sơn/],
 ['pen',/bút|viết|phấn|thước/],['book',/sách|sổ|cuốn|vở|bản vẽ|bản đồ|báo cáo|tờ giấy|danh sách/],
 ['tag',/thẻ|bảng|vé|phiếu|huy hiệu|biển|dấu|nhãn|giấy|tờ/],
 ['lens',/kính|ống kính/],['camera',/máy quay|ảnh|camera/],['screen',/màn hình|máy tính|laptop|điện thoại|máy/],
 ['car',/xe|ô tô|taxi/],['boat',/tàu|thuyền|xuồng/],['bridge',/cầu/],['ladder',/thang/],
 ['fire',/lửa|cháy|than hồng/],['light',/đèn|bóng sáng|ánh sáng/],['plant',/cây|hoa trồng|bồn/],['flower',/hoa|bó hoa/],
 ['door',/cổng|cửa|khung mở/],['chair',/ghế|sofa|bàn|tủ|kệ/],['house',/tòa nhà|cửa hàng|tiệm|văn phòng|nhà|phòng/],
 ['fruit',/táo|xoài|cam|chanh|cà chua|dứa|quả|trái/],['ball',/bóng|bi tròn/],
 ['award',/cúp|tượng đài|huy chương|vương miện/],['shield',/khiên|bảo hộ|bảo vệ/],['heart',/trái tim|tim|tình yêu/],
 ['animal',/thỏ|mèo|chó|sóc|cáo|gấu|vẹt|cú|ong|kiến|sên|chim|vịt|cá |voi|hươu|ngựa|cừu|ếch/],
 ['hands',/tay nắm|bắt tay|bàn tay|tay|găng/],['person',/em bé|người|bạn|học sinh|thợ|nhân viên|cô gái|nhạc sĩ|bé|mặt|khách|kỹ sư/],
 ['gear',/bánh răng|động cơ|quạt/],['tool',/cờ lê|búa|xẻng|mỏ lết|kéo|kìm|công cụ|dụng cụ|khoan|kim|cưa/],
 ['lever',/công tắc|nút bấm|nút|cần gạt/],['flag',/cờ|đích|chốt/],['ribbon',/dây|ruy băng|băng chuyền|nếp gấp/],
 ['chart',/điểm|vạch|số liệu|đồ thị|tiến độ/],['path',/mũi tên|đường|bước chân|chạy/],['note',/nhạc|đàn|âm thanh/],
 ['cube',/viên|khối|đá|gạch|cân|tượng|khuôn/],['box',/hộp|hòm|rương|kiện|túi|sọt|cặp|thùng|giỏ/],
 ];
 const classify=(v)=>rules.find(([,r])=>r.test(String(v||'').normalize('NFC').toLowerCase()))?.[0]||'generic';
 function draw(label,kind='actor') {
  const name=classify(label);
  const body=P[name]();
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" data-kind="${name}" class="loci-marker">
    <ellipse cx="50" cy="94" rx="32" ry="4" fill="#153d47" opacity=".30"/>
    <g stroke="${ink}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
 }
 window.VocaIcons={draw,classify};
})();
