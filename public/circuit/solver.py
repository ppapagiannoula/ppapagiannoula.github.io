import json

def solve(payload):
    data = json.loads(payload)
    voltage = float(data['voltage'])
    resistance = float(data['resistance'])
    if not 0 <= voltage <= 5 or not 220 <= resistance <= 1000:
        raise ValueError('Invalid circuit parameters')
    if len(data['connected']) != 3 or any(type(v) is not bool for v in data['connected']):
        raise ValueError('Expected three boolean connections')

    drops = [2.0, 3.0, 2.2]
    currents = [max(0.0, (voltage-drop)/resistance)*1000 if connected else 0.0
                for connected, drop in zip(data['connected'], drops)]
    return json.dumps({'currents': currents, 'total': sum(currents),
                       'power': sum(i*i*resistance/1000 for i in currents)})
