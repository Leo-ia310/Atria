import assert from "node:assert/strict";
import {test} from "node:test";
import {parsePaymentInput} from "../../lib/pos-money";
import {paymentAmountSchema,remainingAfterPayment} from "../../lib/payment-amount";
import {periodAutomationSchema,periodAutomationNotice} from "../../lib/period-automation-policy";
test("payment text is checked before IEEE-754 rounding",()=>{
  for(const value of ["189.999999999999999999","190.001","2.05e2","NaN","-1","190.000","1.2.3"]){assert.throws(()=>parsePaymentInput(value));assert.equal(paymentAmountSchema.safeParse(value).success,false);}
  assert.equal(parsePaymentInput("189.99"),189.99);assert.equal(parsePaymentInput("190,00"),190);assert.equal(parsePaymentInput("0"),0);
  assert.equal(paymentAmountSchema.safeParse(1.001).success,false);assert.equal(paymentAmountSchema.parse(0.1+0.2),0.3);
});
test("period automation is opt-in with bounded reminders and grace",()=>{
  const policy=periodAutomationSchema.parse({});assert.equal(policy.abrirAutomaticamente,false);assert.equal(policy.cerrarAutomaticamente,false);
  assert.equal(periodAutomationSchema.safeParse({diasAviso:0}).success,false);assert.equal(periodAutomationSchema.safeParse({diasGraciaCierre:1.5}).success,false);
  assert.match(periodAutomationNotice({},"2026-11-30")!,/hoy/);assert.equal(periodAutomationNotice({avisarFinMes:false},"2026-11-30"),undefined);
  assert.equal(periodAutomationNotice({},"2026-11-01"),undefined);
});
test("one cent still owed is not silently forgiven",()=>{
  assert.equal(remainingAfterPayment(190,189.99),0.01);
  assert.equal(remainingAfterPayment(190,190),0);
  assert.throws(()=>remainingAfterPayment(190,190.01));
  assert.throws(()=>remainingAfterPayment(190,0));
  assert.equal(remainingAfterPayment(190.0001,190),0.0001);
  assert.equal(remainingAfterPayment(0.3,0.1),0.2);
});
