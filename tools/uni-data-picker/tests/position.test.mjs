import test from 'node:test'
import assert from 'node:assert/strict'
import { getDropdownPlacement } from '../../../uni_modules/uni-data-picker-x/components/uni-data-picker/uni-data-picker-position.ts'

const viewport = { left: 0, top: 0, width: 1024, height: 800, layoutHeight: 800 }
test('keeps a dropdown below its field when enough space is available', () => {
  const p = getDropdownPlacement({left:100,top:100,bottom:132,width:240},viewport)
  assert.equal(p.above,false);assert.equal(p.top,136);assert.equal(p.width,240);assert.equal(p.maxHeight,400)
})
test('anchors above by bottom edge and caps to actual available space', () => {
  const p = getDropdownPlacement({left:100,top:740,bottom:772,width:240},viewport)
  assert.equal(p.above,true);assert.equal(p.bottom,64);assert.equal(p.maxHeight,400)
  const short = getDropdownPlacement({left:10,top:90,bottom:122,width:240},{...viewport,height:140,layoutHeight:140})
  assert.equal(short.above,true);assert.equal(short.maxHeight,70)
})
test('clamps oversized and off-edge fields within the visible horizontal bounds', () => {
  for (const [left,width] of [[-40,240],[990,240],[-20,2000]]) {
    const p = getDropdownPlacement({left,top:100,bottom:132,width},viewport)
    assert(p.left>=4);assert(p.left+p.width<=1020);assert(p.width<=width)
  }
})
test('uses visual viewport offsets and layout height for bottom coordinates', () => {
  const p = getDropdownPlacement({left:50,top:420,bottom:452,width:280},{left:80,top:200,width:400,height:300,layoutHeight:800})
  assert.equal(p.above,true);assert.equal(p.left,84);assert.equal(p.bottom,384);assert.equal(p.maxHeight,150)
})
test('does not open offscreen fields or an unusable viewport', () => {
  assert.equal(getDropdownPlacement({left:10,top:800,bottom:832,width:100},viewport),null)
  assert.equal(getDropdownPlacement({left:10,top:-50,bottom:0,width:100},viewport),null)
  assert.equal(getDropdownPlacement({left:0,top:1,bottom:2,width:1},{...viewport,width:4,height:4}),null)
})
test('keeps chosen geometry inside the viewport for a grid of valid field positions', () => {
  for(const height of [40,100,300,800]) for(const top of [4,height/3,height-36]) {
    const v={...viewport,height,layoutHeight:height}
    const p=getDropdownPlacement({left:5,top,bottom:top+32,width:300},v)
    if(!p)continue
    const edge=p.above ? height-p.bottom : p.top
    assert(p.maxHeight<=height/2)
    if(p.above)assert(edge-p.maxHeight>=4-0.001)
    else assert(edge+p.maxHeight<=height-4+0.001)
  }
})
