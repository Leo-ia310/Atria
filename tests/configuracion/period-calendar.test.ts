import test from 'node:test';
import assert from 'node:assert/strict';
import {currentPeriodMonth,periodLabel} from '../../lib/period-calendar';
test('el mes contable actual respeta la zona de la empresa al cambiar de año',()=>{
  const instant=new Date('2027-01-01T03:00:00Z');
  assert.deepEqual(currentPeriodMonth('America/Managua',instant),{anio:2026,mes:12});
  assert.deepEqual(currentPeriodMonth('UTC',instant),{anio:2027,mes:1});
  assert.equal(periodLabel({anio:2026,mes:12}),'Diciembre 2026');
});
