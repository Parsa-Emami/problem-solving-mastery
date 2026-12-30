export async function openPicker(page){
  const summary=page.locator('#track-picker > summary');
  await summary.waitFor({state:'visible'});
  if(!await page.locator('#track-picker').evaluate(node=>node.open))await summary.click();
}
