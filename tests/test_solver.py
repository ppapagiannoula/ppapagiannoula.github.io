import json, unittest, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'public/circuit'))
from solver import solve
class SolverTests(unittest.TestCase):
    def run_circuit(self, connected, voltage=5, resistance=330):
        return json.loads(solve(json.dumps(dict(connected=connected, voltage=voltage,resistance=resistance))))
    def test_open(self):
        self.assertEqual(self.run_circuit([False]*3)['total'],0)
    def test_single(self):
        r=self.run_circuit([True,False,False]);self.assertAlmostEqual(r['total'],3000/330);self.assertAlmostEqual(r['power'],9000/330)
    def test_parallel(self):
        r=self.run_circuit([True]*3);self.assertAlmostEqual(r['total'],7800/330)
    def test_below_threshold(self):
        self.assertEqual(self.run_circuit([True]*3,1)['total'],0)
    def test_invalid(self):
        with self.assertRaises(ValueError):self.run_circuit([True]*3,6)
if __name__=='__main__':unittest.main()
