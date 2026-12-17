import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';
const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/siteNavigation.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports});
test('site navigation selects sections for detail/edit routes, shopping and overseas scopes without selecting content on shopping pages',()=>{for(const [path,scope,key] of [['/','', 'home'],['/reviews/item/edit','','reviews'],['/watchlist/items','','watchlist'],['/recommendations/fashion','','recommendations'],['/restaurants/items','overseas','overseas'],['/restaurants/map/overseas','','overseas'],['/restaurants/map','','overseas'],['/restaurants/items','','restaurants'],['/drinks/new','','drinks'],['/admin/api-status','','admin'],['/account','','account']]){assert.equal(exports.siteSection(path,scope),key);}assert.ok(!exports.contentSections.includes(exports.siteSection('/recommendations/fashion')));assert.equal(exports.siteSectionLabel('/account'),'마이페이지');assert.equal(exports.siteSectionLabel('/exchange-rates'),'환율 안내');});

test('public navigation keeps working services and removes suspended shopping destinations', () => {
  assert.ok(!exports.informationNavigation.some(item => item.href.startsWith('/recommendations')));
  for (const key of ['japan-convenience','departures','exchange-rates','release-calendar','lck-calendar','lck-analysis']) {
    assert.ok(exports.informationNavigation.some(item => item.key === key));
  }
  assert.equal(exports.siteSectionLabel('/recommendations/fashion'), '쇼핑 안내');
});

test('discovery routes select the proper menu even on game and city detail pages',()=>{
  for(const [path,label] of [['/japan-convenience','일본 편의점 신상품'],['/game-deals','게임 할인'],['/game-deals/abcdefghi','게임 할인'],['/japan-weather/tokyo','일본 날씨']]){
    assert.equal(exports.siteSectionLabel(path),label);
    assert.ok(exports.informationNavigation.some(item=>item.key===exports.siteSection(path)));
  }
});

test('recipes appear in record navigation and the mobile content menu',()=>{
  assert.ok(exports.archiveNavigation.some(item=>item.key==='recipes' && item.href==='/recipes'));
  assert.ok(exports.contentSections.includes('recipes'));
  assert.equal(exports.siteSectionLabel('/recipes/example/edit'),'요리 레시피');
});
