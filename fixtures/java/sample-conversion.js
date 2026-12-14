  it('shows the part name', async function () {
    const name = await driver.findElement(By.id('part-name'));
    await driver.wait(until.elementTextIs(name, 'Demo Bracket'), 10000);
  });

  it('exports the part', async function () {
    const status = await driver.findElement(By.id('status'));
    assert.strictEqual(await status.getText(), 'Ready');
    await driver.findElement(By.id('export')).click();
    await driver.wait(until.elementTextIs(status, 'Exported'), 10000);
  });
