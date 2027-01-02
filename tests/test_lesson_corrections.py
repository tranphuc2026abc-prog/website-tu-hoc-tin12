import sys,json,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from lesson_corrections import CORRECTIONS,correct_text,correct_tree
BAD={
 'ICT12_B12':['mã hóa ký tự dạng dấu chấm/sao'],
 'ICT12_B14':['mặc định tương đương `2em`','mức ưu tiên cao nhất tuyệt đối','CSS nội tuyến > CSS trong > CSS ngoài','Ưu tiên tuyệt đối màu đỏ','mức ưu tiên cao nhất;'],
 'ICT12_B16':['Không thiết lập được `width` và `height`.'],
 'ICT12_B17':['Ưu tiên cao nhất tuyệt đối','Media Query (`@media` phụ thuộc kích thước màn hình thiết bị).','Mẫu nào có tổng điểm lớn hơn sẽ chiến thắng']
}
EXPECTED={
 'ICT12_B12':['không tự mã hóa dữ liệu'],
 'ICT12_B14':['giá trị ban đầu là `normal`','không có thứ bậc cố định','specificity bằng 0'],
 'ICT12_B16':['Phần tử thay thế nội tuyến như `<img>` vẫn có thể đặt width/height'],
 'ICT12_B17':['không tự tăng specificity','so sánh bộ ba','không tuyệt đối cao nhất']
}
class CorrectionTest(unittest.TestCase):
    def test_derived_content_and_legacy_stale_removed(self):
        for lid,bad in BAD.items():
            p=ROOT/'data/lessons'/f'{lid}.js'
            raw=p.read_text(encoding='utf-8')
            o=json.loads(raw.split(']=',1)[1].rstrip(';\n'))
            for x in bad:self.assertNotIn(x,raw,lid)
            for x in EXPECTED[lid]:self.assertIn(x,raw,lid)
            self.assertEqual(o,correct_tree(lid,o),lid)
    def test_source_correction_is_idempotent(self):
        for lid,pairs in CORRECTIONS.items():
            source=(ROOT/'nguon/kien-thuc-chuan-hoa'/f'BAI_{lid[-2:]}.md').read_text(encoding='utf-8')
            self.assertEqual(source,correct_text(lid,source))
            for a,b in pairs:
                self.assertEqual(correct_text(lid,a),b)
                self.assertEqual(correct_text(lid,b),b)
if __name__=='__main__':unittest.main()
