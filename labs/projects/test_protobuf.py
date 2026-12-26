"""Real compiler and binary clients. See native.md for prerequisites."""
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent


class BinaryBilling(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        d = tempfile.TemporaryDirectory()
        cls.addClassCleanup(d.cleanup)
        cls.path = Path(d.name)
        for src in ['orders.proto','orders.cc']:
            shutil.copyfile(HERE/src, cls.path/src)
        cls.invoke('protoc','--cpp_out=.','orders.proto')
        cls.invoke('g++','-std=c++17','orders.cc','orders.pb.cc','-lprotobuf','-pthread','-o','orders')

    @classmethod
    def invoke(cls, *args, raw=b'', status=0):
        p = subprocess.run(args, input=raw, cwd=cls.path, capture_output=True, timeout=90)
        if p.returncode != status:
            raise AssertionError((args, p.returncode, p.stderr.decode(errors='replace')[:800]))
        return p.stdout

    def write(self, fields, version='Bridge'):
        return self.invoke('protoc','--encode=lab.'+version,'orders.proto',
                           raw=('order_id: "A" '+fields).encode())

    def test_archlab__old_new_and_rollback(self):
        for value, result in [('0.00',b'0'),('7.05',b'705'),('92233720368547758.07',b'9223372036854775807')]:
            old = self.write('total: "'+value+'"', 'Old')
            dual = self.invoke('./orders','dual',raw=old)
            new = self.write('total_cents: '+result.decode(), 'Retired')
            for reader in ['old','read','retired']:
                self.assertEqual(self.invoke('./orders', reader, raw=dual),result)
            self.assertEqual(self.invoke('./orders','read',raw=old),result)
            self.assertEqual(self.invoke('./orders','read',raw=new),result)
            self.invoke('./orders','old',raw=new,status=2)
            self.invoke('./orders','retired',raw=old,status=2)

    def test_archlab__conflict_and_invalid_amounts(self):
        self.invoke('./orders','read',raw=self.write('total: "7.05" total_cents: 750'),status=3)
        for fields in ['', 'total: "92233720368547758.08"', 'total: "17.0"', 'total_cents: -1']:
            self.invoke('./orders','read',raw=self.write(fields),status=2)

    def test_archlab__compiler_rejects_tag_or_name_reuse(self):
        schema = (self.path/'orders.proto').read_text()
        for field in ['string discount = 2;', 'string total = 9;']:
            (self.path/'bad.proto').write_text(schema.replace('reserved 2;', 'reserved 2;\n  '+field))
            p = subprocess.run(['protoc','--cpp_out=.','bad.proto'], cwd=self.path, capture_output=True)
            self.assertEqual(p.returncode,1)
            self.assertIn(b'reserved',p.stderr.lower())
