// Test calculations matching app.js logic
try {
  const weightBig = 520.5;
  const weightSmall = 210.0;
  const rateBig = 180;
  const rateSmall = 220;
  const transportRate = 3;
  const advanceBig = 15000;
  const advanceSmall = 5000;
  const fertilizerBig = 4500;
  const fertilizerSmall = 0;

  const deductBig = Math.round((weightBig * 0.02) * 10) / 10;
  const deductSmall = Math.round((weightSmall * 0.02) * 10) / 10;

  const netBig = Math.round((weightBig - deductBig) * 10) / 10;
  const netSmall = Math.round((weightSmall - deductSmall) * 10) / 10;

  const earningsBig = netBig * rateBig;
  const earningsSmall = netSmall * rateSmall;
  const grossEarnings = earningsBig + earningsSmall;

  const transportCost = Math.round((netBig + netSmall) * transportRate * 100) / 100;
  const totalAdvance = advanceBig + advanceSmall;
  const totalFertilizer = fertilizerBig + fertilizerSmall;

  const finalNetPayable = Math.round((grossEarnings - (transportCost + totalAdvance + totalFertilizer)) * 100) / 100;

  console.log('Big Leaves Deduction (expected 10.4):', deductBig);
  console.log('Small Leaves Deduction (expected 4.2):', deductSmall);
  console.log('Big Leaves Net (expected 510.1):', netBig);
  console.log('Small Leaves Net (expected 205.8):', netSmall);
  console.log('Gross Earnings (expected 137094):', grossEarnings);
  console.log('Transport Cost (expected 2147.70):', transportCost);
  console.log('Total Advance (expected 20000):', totalAdvance);
  console.log('Total Fertilizer (expected 4500):', totalFertilizer);
  console.log('Final Net Payable (expected 110446.30):', finalNetPayable);

  if (deductBig !== 10.4) throw new Error('Deduction big mismatch');
  if (deductSmall !== 4.2) throw new Error('Deduction small mismatch');
  if (netBig !== 510.1) throw new Error('Net big mismatch');
  if (netSmall !== 205.8) throw new Error('Net small mismatch');
  if (grossEarnings !== 137094) throw new Error('Gross mismatch');
  if (transportCost !== 2147.7) throw new Error('Transport mismatch');
  if (finalNetPayable !== 110446.3) throw new Error('Final net payable mismatch');
  console.log('\nSUCCESS: All calculations matched user spreadsheet figures perfectly!');
} catch (error) {
  console.error('\nFAILURE: ', error.message);
  process.exit(1);
}
