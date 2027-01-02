// Run with node tests/katharsis.cjs from the Blogs checkout. No network or credentials.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = p => fs.readFileSync(p, 'utf8');
const reader = read('common.js'), publisher = read('site.js');
const { publicPosts } = require('../.github/scripts/reader-assets.cjs');
const clock = class extends Date { static now() { return Date.parse('2027-01-02T06:00:00Z'); } };
const ctx = vm.createContext({ Date: clock });
function load(code, names) {
  for (const name of names) {
    const fn = code.match(new RegExp('^(?:async )?function '+name+'\\([^]*?^}', 'm'));
    assert.ok(fn, name);
    vm.runInContext(fn[0],ctx);
  }
}
load(reader,['entryStamp','nowStamp','isScheduled','todayLocal','nowTime']);
load(publisher,['requireRelease','isUsed','usedPosts','publishToGithub','publishNotes','buildSitemap']);
const item = {slug:'sample',title:'Test',body:'unreleased',dirty:true,date:'2027-01-02',time:'11:31'};
async function test() {
  for (const zone of ['Asia/Kolkata','UTC','America/New_York']) {
    process.env.TZ = zone;
    assert.equal(ctx.nowStamp(),'2027-01-02 11:30');
    for (const time of ['9:00','09:00','11:30','11:31']) {
      const row = {...item,time};
      assert.equal(ctx.isScheduled(row),time==='11:31');
      assert.equal(publicPosts([row],ctx.nowStamp()).length,time==='11:31'?0:1);
    }
  }
  for (const flag of [{private:true},{draft:true},{folder:'personal/private'},{props:{hidden:true}},{status:'scheduled'},{visibility:'unlisted'}]) {
    assert.equal(publicPosts([{...item,time:'09:00',...flag}],ctx.nowStamp()).length,0);
  }
  const store = {posts:[{...item, time:'10:00'},item],deleted:[]};
  for (const send of [ctx.publishToGithub,ctx.publishNotes]) {
    await assert.rejects(send({},store,()=>{}),/Public uploads are paused/);
  }
  assert.equal(item.body,'unreleased');
  assert.doesNotThrow(()=>ctx.requireRelease([{...item,time:'11:30'}]));
  Object.assign(ctx,{feedUrl:()=> 'https://example.org', newestFirst:x=>x,escapeHtml:x=>x});
  const xml=ctx.buildSitemap([{...item,date:'2026-12-31',updated:'2027-01-01'},item]);
  assert.equal(xml.match(/<lastmod>2027-01-01/g).length,2);
  for (const icon of JSON.parse(read('manifest.webmanifest')).icons) {
    const png=fs.readFileSync(icon.src);
    assert.equal(icon.type,'image/png');
    assert.equal(icon.sizes,png.readUInt32BE(16)+'x'+png.readUInt32BE(20));
  }
  console.log('Publishing, clock, sitemap and manifest checks passed');
}
test().catch(error=>{console.error(error);process.exitCode=1});
