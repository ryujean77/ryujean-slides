'use strict';
const API='https://gangsasign.com/v1';
const $=s=>document.querySelector(s);
function el(tag,text='',css=''){
  const e=document.createElement(tag);
  e.textContent=text;e.className=css;return e;
}
function btn(text,css,onclick){
  const button=el('button',text,css);button.type='button';button.onclick=onclick;return button
}
const states={pending:'승인 대기',approved:'승인 완료',returned:'수정 요청',cancelled:'요청 취소'};
const actions={send:'강사 요청',resend:'수정 후 재요청',approve:'기관 승인',return:'기관 수정 요청',cancel:'요청 취소',renew:'링크 재발급'};
function mobileKey(){
  try{
    const k='lecture-check:phone:1';
    let t=localStorage.getItem(k);
    if(!/^t2[a-f0-9]{48}$/.test(t)){
      t='t2'+Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
      localStorage.setItem(k,t)
    }
    return t
  }catch{return ''}
}
const authKey='lecture-check:oauth';
let pendingLogin=null,verified=null,drive=null,pinReady=false;
const receipt=location.hash.match(/^#google-([a-f0-9]{64}|expired)$/)?.[1];
if(receipt){
  try{pendingLogin=JSON.parse(sessionStorage.getItem(authKey));sessionStorage.removeItem(authKey)}catch{}
  const original=pendingLogin?.guest;
  history.replaceState(null,'',location.pathname+'?mobile=1'+(/^g2[a-f0-9]{48}$/.test(original)?'#'+original:''))
}
const fragment=location.hash.slice(1);
const phone=!fragment&&new URLSearchParams(location.search).has('mobile');
const ticket=phone?mobileKey():fragment;
const role={t:'teacher',g:'office',m:'admin',v:'reader'}[ticket[0]];
const form=$('#editor');
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const duration=m=>(m>=60?Math.floor(m/60)+'시간 ':'')+(m%60?m%60+'분':'');
const stamp=s=>s.slice(0,10)+' '+s.slice(11,16);
const expiry=t=>stamp(new Date(t+32400000).toISOString());
let today='',requestKey='',editing=null,items=[],offset=0,revision=0,busy=false,loading=false,done=false;
const expired=r=>r.expires<=Date.now()+offset;
function announce(message='',error=false){
  $('#notice').textContent=message;$('#notice').className=error?'error':'success';
  $('#notice').hidden=!message;
}
function finish(title,detail){
  done=true;$('main').hidden=true;$('#sync').hidden=true;$('#indicator').textContent='';
  announce();$('#gate').replaceChildren(el('h1',title),el('p',detail));$('#gate').hidden=false;
  window.scrollTo(0,0)
}
async function call(payload,auth=ticket){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),payload.action==='sendPin'?26000:12000);
  try{
    const response=await fetch(API,{method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},
      body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
    const data=await response.json();
    if(!response.ok)throw Object.assign(new Error(data.error),{status:response.status});
    offset=data.now-Date.now();today=data.today;return data
  }catch(e){
    if(e.status)throw e;
    throw new Error('서버 연결을 확인하고 새로고침하세요. 처리 여부가 불확실하면 강사에게 확인해 주세요.')
  }finally{clearTimeout(timer)}
}
function failure(e){
  if([403,410].includes(e.status))finish('링크를 사용할 수 없습니다',e.message);
  else{announce(e.message,true);$('#notice').scrollIntoView({block:'nearest'});$('#indicator').textContent='요청을 확인하세요.'}
}
async function submit(payload,message,after){
  if(done||busy)return;
  busy=true;revision++;document.body.classList.add('busy');
  try{
    const result=await call(payload);
    if(role==='office'){
      finish(result.status==='approved'?'강의를 승인했습니다':'수정을 요청했습니다',
        '요청 '+result.id+'번의 처리 결과가 강사 화면에 반영됩니다. 이 링크는 닫혔습니다.');
      if(result.issued){
        $('#gate').replaceChildren(el('h1','확인서를 발급했어요'),el('p','강사에게도 같은 기록이 보입니다. 창을 닫기 전에 PDF를 보관하세요.'));
        $('#gate').append(issuedPanel(result.issued,false,result.document))
      }
      return
    }
    if(after)after();
    announce(message);window.scrollTo(0,0)
  }catch(e){failure(e)}
  finally{
    busy=false;document.body.classList.remove('busy');
    if(!done)await refresh(true)
  }
}
async function refresh(force=false){
  if(done||busy||loading&&!force)return;
  const seq=++revision;loading=true;
  try{
    const data=await call({action:'list'});
    if(done||seq!==revision)return;
    const first=$('main').hidden;
    const old=items;
    const changed=JSON.stringify(old)!==JSON.stringify(data.items)||JSON.stringify(drive)!==JSON.stringify(data.drive||null);
    drive=data.drive||null;
    pinReady=data.pinReady===true;
    items=data.items;
    $('#gate').hidden=true;$('main').hidden=false;$('#'+role).hidden=false;
    if(role==='teacher'){
      if(first&&!items.length)openEditor();
      if(editing&&!items.some(r=>r.id===editing.id&&r.status==='returned'&&r.version===editing.version)){
        closeEditor();announce('다른 화면에서 수정된 요청입니다. 최신 내용을 확인하세요.')
      }
      const recent=items.find(r=>['approved','returned'].includes(r.status)&&old.some(x=>x.id===r.id&&x.status==='pending'));
      if(recent){
        announce('요청 '+recent.id+'번 · '+(recent.status==='approved'?'기관이 승인했습니다.':'담당자가 수정을 요청했습니다.'));
        $('#filter').value=''
      }
    }
    if(first||changed||force||document.querySelector('.yellow')&&items.some(r=>r.status==='pending'&&expired(r)))render();
    $('#indicator').textContent=role==='office'?'열람만으로는 승인되지 않습니다.':'연결됨 · 10초마다 자동 확인'
  }catch(e){if(seq===revision&&!done)failure(e)}
  finally{if(seq===revision)loading=false}
}
function sharing(r){
  const box=el('section','','share');
  const link='https://eduseal.gangsasign.com/app/?mobile=1#'+r.ticket;
  const message='[강사사인] 강의 내역 확인을 부탁드립니다. '+(r.mailRequired?'업무 메일로 인증번호를 받아 확인 후 발급해 주세요. 가입은 필요 없어요.':'가입 없이 승인하거나 수정을 요청하실 수 있습니다.')+'\n'+expiry(r.expires)+'까지 (한국 시간)\n'+link;
  const info=el('p',expired(r)?'기한이 지났습니다. 링크를 재발급하세요.':expiry(r.expires)+'까지 · 이 요청 한 건만 열립니다. 담당자와의 1:1 채팅에 보내세요.');
  if(r.mailRequired)box.append(el('strong','담당자 이메일 확인 필요'));
  box.append(info);
  const copy=async()=>{
    try{await navigator.clipboard.writeText(message);info.textContent='요청 문구와 링크를 복사했습니다. 카카오톡에 붙여넣으세요.'}
    catch{
      let field=box.querySelector('textarea');
      if(!field){field=el('textarea');field.readOnly=true;field.rows=5;field.setAttribute('aria-label','복사할 카카오톡 문구');box.append(field)}
      field.value=message;field.focus();field.select();field.setSelectionRange(0,message.length);
      info.textContent='아래 문구를 길게 눌러 복사한 뒤 카카오톡에 붙여넣으세요.'
    }
  };
  if(!expired(r)){
    box.append(btn('카카오톡으로 공유','yellow',async()=>{
      if(!navigator.share){await copy();return}
      try{
        await navigator.share({title:'강의 확인 요청',text:message});
        info.textContent='카카오톡 대화방에서 전송 여부를 확인하세요.'
      }catch(e){if(e.name!=='AbortError')await copy()}
    }),btn('요청 문구와 링크 복사','outline',copy));
    box.append(el('small','공유 목록에서 카카오톡을 선택하세요. 목록이 없으면 복사해서 보내세요.'))
  }
  const tools=el('div','','tools');
  for(const [action,title] of [['renew','링크 재발급'],['cancel','요청 취소']]){
    tools.append(btn(title,'plain',()=>{
      if(confirm(title+' 시 기존 링크는 즉시 닫힙니다. 진행할까요?'))
        submit({action,id:r.id,version:r.version,ticket:r.ticket},action==='cancel'?'요청을 취소했습니다.':'새 링크를 보내세요. 이전 링크는 닫혔습니다.')
    }))
  }
  box.append(tools);return box
}

let stage=0;
const screens=['basics','schedule','review'];
function displayStep(index){
  stage=index;
  screens.forEach((s,i)=>$('#'+s).hidden=i!==stage);
  $('#prev').hidden=stage===0;
  $('#step').textContent=(stage+1)+' / 3';
  $('progress').value=stage+1;
  $('#send').textContent=stage===2?(editing?'수정한 링크 만들기':'확인 요청 링크 만들기'):'다음';
  if(stage===2){
    const f=form.elements;
    const summary=$('#summary');
    summary.replaceChildren(el('h3',f.course.value),el('p',f.org.value+' · '+$('#total').textContent));
    for(const row of readRows())summary.append(el('div',row.date+'　'+row.start+' – '+row.end+' · 휴게 '+row.pause+'분'))
  }
  window.scrollTo(0,0)
}
function openEditor(record=null){
  editing=record;requestKey=random();form.reset();
  $('#mailChoice').hidden=$('#mailHelp').hidden=!phone;
  $('#needMail').checked=phone&&(!record||record.mailRequired===true);
  const data=record?.data||{org:'연습 교육원',course:'기록 실습 예시',teacher:items[0]?.data.teacher||'강사 A',place:'',
    rows:[{date:new Date(Date.parse(today)-86400000).toISOString().slice(0,10),start:'13:00',end:'14:30',pause:0}]};
  for(const input of form.querySelectorAll('.fields input')){input.setCustomValidity('');input.value=data[input.name]}
  $('#reason').hidden=!record;
  $('#reason').textContent=record?'수정 요청　'+record.events.at(-1).note:'';
  $('#rows').replaceChildren();data.rows.forEach(r=>appendRow(r));
  $('#compose').hidden=true;form.hidden=false;$('#closeForm').hidden=!items.length;
  document.body.classList.add('editing');
  refreshTotal();displayStep(0)
}
function closeEditor(){
  editing=null;form.hidden=true;$('#compose').hidden=false;document.body.classList.remove('editing')
}
$('#prev').onclick=()=>displayStep(stage-1);
$('#compose').onclick=()=>{announce();openEditor()};
$('#closeForm').onclick=closeEditor;
function appendRow(data){
  const root=$('#rows');
  if(root.children.length>=4)return;
  const block=$('#session').content.firstElementChild.cloneNode(true);
  block.open=!data||!root.children.length;
  const fields=block.querySelectorAll('input');
  fields[0].max=today;
  [data?.date||'',data?.start||'13:00',data?.end||'14:30',data?.pause??0].forEach((v,i)=>fields[i].value=v);
  block.querySelector('button').onclick=()=>{if(root.children.length>1){block.remove();refreshTotal()}};
  root.append(block)
}
$('#add').onclick=()=>{appendRow();refreshTotal();$('#rows').lastElementChild.querySelector('input').focus()};
const minute=t=>t?Number(t.slice(0,2))*60+Number(t.slice(3,5)):NaN;
function readRows(){
  return [...$('#rows').children].map(block=>{
    const [date,start,end,pause]=[...block.querySelectorAll('input')].map(e=>e.value);
    return {date,start,end,pause:Number(pause)}
  })
}
function refreshTotal(){

  const rows=readRows();let total=0,valid=true;
  rows.forEach((r,i)=>{
    const block=$('#rows').children[i],fields=[...block.querySelectorAll('input')];
    fields.forEach(f=>f.setCustomValidity(''));
    const a=minute(r.start),b=minute(r.end),length=b-a-r.pause;
    if(b<=a)fields[2].setCustomValidity('종료 시각을 시작보다 늦게 입력하세요.');
    else if(length<=0)fields[3].setCustomValidity('휴게 시간이 너무 깁니다.');
    if(r.date&&rows.slice(0,i).some(t=>t.date===r.date&&minute(t.start)<b&&minute(t.end)>a))
      fields[0].setCustomValidity('같은 날의 수업이 겹칩니다.');
    const ok=fields.every(f=>f.validity.valid);
    valid=valid&&ok; total+=length;
    block.querySelector('summary').textContent=(i+1)+'회　'+(r.date||'날짜 선택')+'　'+r.start+' – '+r.end+'　'+(ok?length+'분':'확인 필요');
    block.querySelector('button').disabled=rows.length===1
  });
  $('#add').disabled=rows.length===4;
  $('#total').textContent=rows.length+'회 · '+(valid?duration(total):'일정 확인 필요')
}
form.addEventListener('input',e=>{{e.target.setCustomValidity('');refreshTotal()}});
form.addEventListener('invalid',e=>{const block=e.target.closest('details');if(block)block.open=true},true);

form.onsubmit=e=>{
  e.preventDefault();
  const panel=$('#'+screens[stage]);
  for(const field of panel.querySelectorAll('input')){
    if(field.required&&!field.value.trim())field.setCustomValidity('내용을 입력해 주세요.');
    if(!field.reportValidity())return
  }
  if(stage===1){
    const i=readRows().findIndex(s=>Date.parse(s.date+'T'+s.end+':00+09:00')>Date.now()+offset);
    if(i>=0){
      const input=$('#rows').children[i].querySelectorAll('input')[2];
      input.setCustomValidity('이미 끝난 수업 시간을 입력해 주세요.');input.reportValidity();return
    }
  }
  if(stage<2){displayStep(stage+1);return}
  const data={rows:readRows()};
  for(const f of form.querySelectorAll('.fields input'))data[f.name]=f.value.trim()||'미기재';
  submit({action:editing?'resend':'send',key:requestKey,confirmed:true,id:editing?.id,version:editing?.version,data,mailRequired:phone&&$('#needMail').checked},
    '링크가 준비됐어요. 카톡으로 담당자에게 보내세요.',()=>{closeEditor();$('#filter').value=''})
};

function card(r){
  const d=r.data;
  const item=el('article','','record');
  item.dataset.id=r.id;item.dataset.version=[r.version,r.status].join('-');
  const top=el('div','','line');
  top.append(el('small','요청 '+r.id+' · '+r.version+'판'),el('strong',states[r.status],'badge '+r.status));
  item.append(top,el('h3',d.course),el('p',d.org+' · '+d.teacher+' · '+d.place));
  const list=el('div','','schedule');
  for(const row of d.rows){
    const line=el('div');
    for(const value of [row.date,row.start+' – '+row.end,'휴게 '+row.pause+'분',row.minutes+'분'])line.append(el('span',value));
    list.append(line)
  }
  item.append(list,el('strong','총 '+d.rows.length+'회　'+duration(d.total),'sum'));
  const event=r.events.at(-1);
  if(r.status==='returned')item.append(el('p','수정 사유　'+event.note,'reason'));
  if(r.status==='approved')item.append(el('p',stamp(event.stamp)+' 담당자 승인 · 테스트용','signed'));
  const history=el('details','','timeline');
  history.append(el('summary','처리 이력 · '+r.events.length+'건'));
  r.events.forEach(e=>history.append(el('p',stamp(e.stamp)+'　'+e.version+'판 · '+actions[e.action]+(e.note?' / '+e.note:''))));
  if(role!=='office')item.append(history);
  if(role==='teacher' && r.status==='pending')item.insertBefore(sharing(r),list);
  if(role==='teacher'&&r.status==='returned')item.append(btn('수정 후 다시 요청하기','primary',()=>{announce();openEditor(r)}));
  if(role==='office'&&r.status==='pending')item.append(decision(r));
  if(role==='teacher'&&r.status==='approved')item.append(issuedPanel(r,true));
  if(phone)item.append(btn('기록 삭제','plain erase',()=>{if(confirm('서비스의 기록과 대조 링크가 사라집니다. 이미 저장한 Drive 파일은 남습니다. 삭제할까요?'))submit({action:'erase',id:r.id,version:r.version,confirmed:true},'기록을 삭제했어요.')}));
  return item
}

//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));

// The key is supplied with the verifier, never read from the selected file.
const trustedKeys={1:'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE1AD+a3yFXrRnSJw8KCCdYeO+dFmc2uMKcusAJTRZnEXlW3B/UVBQ0YmW5EMJDwIK5517cmKdNKuEuPcGV1hKhQ=='};
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function readSeal(file){
  if(!file||file.size>16000000)throw Error('강사사인에서 저장한 16MB 이하의 PDF를 선택해 주세요.');
  const head=new TextDecoder().decode(await file.slice(0,32768).arrayBuffer());
  const encoded=head.match(/^%PDF-1\.4\n%EduSeal-v1\n((?:%[A-Za-z0-9+/=.]{1,100}\n)+)%EndSeal\n/);
  if(!encoded)throw Error('이 파일에서 발급 기록을 찾지 못했어요. 이전 버전이나 다시 인쇄한 PDF는 대조할 수 없어요.');
  const chunks=encoded[1].replace(/[%\n]/g,'').split('.');
  if(chunks.length!==2)throw Error('발급 기록을 읽을 수 없어요.');
  if(!globalThis.crypto?.subtle)throw Error('이 브라우저에서는 확인할 수 없어요. 기본 브라우저에서 다시 열어 주세요.');
  try{
    const [bytes,sig]=chunks.map(unpack);
    const key=await crypto.subtle.importKey('spki',unpack(trustedKeys[1]),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,sig,bytes))throw Error();
    const value=JSON.parse(new TextDecoder().decode(bytes));
    if(value.type!=='EduSeal.trial.v1'||value.method!=='link')throw Error();
    if(value.wholeFile===1){
      const blob=new Uint8Array(await file.arrayBuffer());
      const suffix=new TextDecoder().decode(blob.slice(-144));
      const marker=suffix.match(/%EduSeal-File-v1 ([A-Za-z0-9+/]{86}==)\n%%EOF\n$/);
      if(!marker||!suffix.endsWith(marker[0]))throw Error();
      const body=blob.slice(0,blob.length-marker[0].length+6);
      body.set(new TextEncoder().encode('%%EOF\n'),body.length-6);
      if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,unpack(marker[1]),body))throw Error()
    }
    return value
  }catch{throw Error('기록 서명이 일치하지 않아요. 발급 당시 저장한 파일을 다시 선택하세요.')}
}
function archiveView(gate){
  const element=(tag,txt)=>{const node=document.createElement(tag);node.textContent=txt;return node};
  const input=document.createElement('input');
  input.type='file';input.accept='.pdf,application/pdf';input.id='pdf';
  const label=element('label','보관한 확인서 PDF 선택');label.htmlFor=input.id;
  const report=element('article','');report.setAttribute('aria-live','polite');
  gate.replaceChildren(element('h1','보관한 확인서 대조'),element('p','30일이 지나도 발급 당시의 기록을 읽을 수 있어요. 파일은 이 기기에서만 열어요.'),label,input,report,
    element('p','새 양식은 PDF 전체를, 이전 양식은 발급 기록을 대조합니다. 신원·기관 권한과 현재 취소 여부는 별도 확인하세요.'));
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    report.replaceChildren(element('p','기록을 확인하고 있어요.'));input.disabled=true;
    try{
      const r=await readSeal(file),d=r.data;
      report.replaceChildren(element('h2',r.wholeFile===1?'PDF 원본과 발급 기록의 서명이 일치해요':'이전 양식 · 발급 기록의 서명만 일치해요'),
        element('strong','시연용 · '+(r.mail||'링크 확인 · 이메일 미인증')+' · 기관 권한 미인증'),
        element('p','아래 항목을 PDF에 보이는 내용과 직접 비교해 주세요.'),
        element('h3',d.course),element('p',d.org+' · '+d.teacher+' · '+d.place));
      for(const x of d.rows)report.append(element('p',x.date+'　'+x.start+' – '+x.end+'　휴게 '+x.pause+'분'));
      report.append(element('p','총 '+d.total+'분 · '+r.version+'판'),
        element('p',r.unit+' · '+r.duty+' · '+r.alias),
        element('p',r.stamp.slice(0,19).replace('T',' ')+' 확인 (한국 시간)'),
        element('small','기록 ID '+r.serial))
    }catch(e){report.replaceChildren(element('strong',e.message))}
    finally{input.disabled=false}
  }
}

// Device-local PDF. Mobile system fonts handle Korean without a remote font request.
function mobilePDF(kind,r,history,plan,intro){
  const d=r.data,canvas=document.createElement('canvas');
  canvas.width=1240;canvas.height=1754;
  const ctx=canvas.getContext('2d'),images=[];
  const ink='#192535',blue='#1264d6',gray='#536579';
  const font=(size,bold)=>ctx.font=(bold?'700 ':'400 ')+size+'px -apple-system,BlinkMacSystemFont,"Malgun Gothic",sans-serif';
  function line(s,x,y,size,color=ink,bold=false){
    font(size,bold);ctx.fillStyle=color;ctx.fillText(s,x,y)
  }
  let y=0;
  function start(){
    ctx.fillStyle='white';ctx.fillRect(0,0,1240,1754);
    line('강사사인    /    시연용',90,110,27,blue,true);
    line(today,952,110,26,gray);
    line(kind,90,220,58,ink,true);
    ctx.fillStyle='#dae4f1';ctx.fillRect(90,262,1060,2);ctx.fillRect(90,1618,1060,2);
    line('시연용   ·   신원과 기관 권한을 인증하지 않은 예시입니다. 공식 제출 불가',90,1680,23,gray);
    line(String(images.length+1),1090,1680,24,gray);y=340
  }
  function save(){
    const b=atob(canvas.toDataURL('image/jpeg',.91).split(',')[1]);
    images.push(Uint8Array.from(b,c=>c.charCodeAt(0)))
  }
  function space(n){if(y+n>1580){save();start()}}
  function text(value,size=29,bold=false,color=ink,gap=22){
    for(const para of String(value).split('\n')){
      let row='';font(size,bold);
      for(const ch of para){
        if(ctx.measureText(row+ch).width>1040){
          space(size+10);line(row,90,y,size,color,bold);y+=size+16;row=''
        }
        row+=ch
      }
      space(size+10);line(row,90,y,size,color,bold);y+=size+16
    }
    y+=gap
  }
  const title=t=>{space(140);text(t,25,true,blue,6)};
  start();title('강사');text(d.teacher,37,true);
  const schedule=a=>a.rows.map(x=>x.date+'   '+x.start+' – '+x.end+'   휴게 '+x.pause+'분').join('\n');
  let url='',linkTop=0,linkPage=0;
  if(kind==='강사이력서'){
    if(intro){title('소개');text(intro)}
    title('확인한 강의   ·   '+history.length+'건   /   최근 강의순');
    for(const a of history){
      space(245);
      text(a.data.course,33,true,ink,4);
      text(a.data.org+'   ·   '+a.data.rows.length+'회   ·   총 '+a.data.total+'분',27,false,gray,2);
      text(schedule(a.data),25,false,gray,27)
    }
  }else if(kind==='강의계획서'){
    for(const [key,name] of planLabels){title(name);text(plan[key])}
  }else{
    title('강의명');text(d.course,32,true);
    title('기관과 장소');text(d.org+'   ·   '+d.place);
    title('일정    /    총 '+d.total+'분');text(schedule(d));
    title('확인 기록   ·   '+r.version+'판');
    text(stamp(r.events.at(-1).stamp)+' (한국 시간)   ·   '+(r.witness?[r.witness.unit,r.witness.duty,r.witness.alias].join(' / '):'확인자 정보 없음'));
    text(r.witness?.mail||'링크 확인 · 이메일 미인증',25,true,blue);
    if(r.lookup){
      space(220);
      title('온라인 확인번호   ·   기한 내 번호를 눌러 조회하세요');
      linkTop=y;linkPage=images.length;text(r.lookup,32,true,blue);
      text(expiry(r.purge)+'까지 대조 가능   ·   링크 소지자에게만 공유하세요.',24,false,gray);
      url=verifyURL(r.lookup)
    }
    if(r.seal){
      space(170);title('장기 보관   ·   강사사인 발급 기록 포함');
      text('기한 후에도 강사사인에서 ‘보관한 확인서 대조’를 열어 이 PDF를 선택하세요. 원본 파일을 보관하세요. 다시 인쇄하면 기록이 사라질 수 있습니다.',24,false,gray)
    }
  }
  save();canvas.width=canvas.height=1;
  // Build PDF objects using byte offsets. Images remain on the user's phone.
  const chunks=[],offsets=[0],bytes=new TextEncoder();
  let length=0;
  function put(s){const b=typeof s==='string'?bytes.encode(s):s;chunks.push(b);length+=b.length}
  function object(n,s){offsets[n]=length;put(n+' 0 obj\n'+s+'\nendobj\n')}
  put('%PDF-1.4\n');
  if(kind==='강의확인서'&&r.seal){
    put('%EduSeal-v1\n');
    for(const row of r.seal.match(/.{1,96}/g))put('%'+row+'\n');
    put('%EndSeal\n')
  }
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
  images.forEach((im,i)=>{
    const n=3+i*3;
    const box=Math.round(842-(linkTop+12)*842/1754);
    const link=url&&i===linkPage?' /Annots [<< /Type /Annot /Subtype /Link /Rect [40 '+box+' 545 '+(box+30)+'] /Border [0 0 0] /A << /S /URI /URI ('+url+') >> >>]':'';
    object(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R'+link+' >>');
    offsets[n+1]=length;
    put((n+1)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.length+' >>\nstream\n');
    put(im);put('\nendstream\nendobj\n');
    const content='q 595 0 0 842 0 0 cm /Im Do Q\n';
    object(n+2,'<< /Length '+content.length+' >>\nstream\n'+content+'endstream')
  });
  const at=length;
  put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const n of offsets.slice(1))put(String(n).padStart(10,'0')+' 00000 n \n');
  put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+at+'\n%%EOF\n');
  const suffix=kind==='강의확인서'?'_'+d.rows[0].date+'_'+r.id+'-'+r.version:'';
  return new File(chunks,kind+suffix+'_시연용.pdf',{type:'application/pdf'})
}

const publicURL=()=>location.origin+location.pathname+'?mobile=1';
const verifyURL=code=>'https://verify.gangsasign.com/#'+code;
const proofName='강의확인서';
const planLabels=[['title','강의명'],['audience','교육 대상'],['duration','예정 시간'],['goal','학습 목표'],['outline','진행 순서']];
function anchor(t,href,cls=''){
  const a=el('a',t,cls);a.href=href;return a
}
async function startScreen(){
  if(receipt){
    try{
      if(!pendingLogin||receipt==='expired')throw Error('인증 시간이 지났어요. 요청을 시작한 브라우저에서 다시 연결하세요.');
      const result=await call({action:'googleFinish',receipt,verifier:pendingLogin.verifier});
      if(phone)announce('Google 연결 완료 · 확인서 자동 저장이 켜졌어요.');
      else{
        verified=result;
        announce('이메일을 확인했어요. 강의 내용이 맞으면 발급해 주세요.');
        setTimeout(()=>{if(!done){verified=null;render();announce('15분이 지나 다시 인증이 필요해요.',true)}},900000)
      }
    }catch(e){announce(e.message,true)}
  }
  await refresh();
  if(role!=='office')setInterval(()=>{if(!document.hidden)refresh()},10000)
}
async function googleLogin(event){
  const button=event.currentTarget;
  button.disabled=true;
  try{
    const verifier=random()+random();
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
    const challenge=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    sessionStorage.setItem(authKey,JSON.stringify({verifier,guest:phone?'':ticket}));
    const result=await call({action:'googleStart',challenge});
    const url=new URL(result.url);
    if(url.origin!=='https://accounts.google.com')throw Error('Google 주소를 확인할 수 없어요.');
    location.assign(url.href)
  }catch(e){announce(e.message,true);button.disabled=false;window.scrollTo(0,0)}
}
function drivePanel(){
  const box=$('#drive');box.hidden=false;box.replaceChildren();
  const count=drive?.files.filter(x=>x.file).length||0;
  const waiting=(drive?.files.length||0)-count;
  if(!drive||drive.error){
    box.append(el('strong',drive?'자동 저장을 다시 연결해 주세요':'확인서를 내 Drive에 보관하세요'),
      el('p','지금 보관 중인 서명 포함 확인서와 새 발급본을 비공개 폴더에 자동 저장해요.'),
      btn(drive?'Google 다시 연결':'Google 로그인하고 자동 저장','primary',googleLogin));
    box.append(el('small','선택 사항 · 이 앱에서 만든 파일의 접근 권한을 허용하세요. 카톡에서는 기본 브라우저로 열어 주세요.'))
  }else{
    box.append(el('strong','Drive 자동 저장 중 · '+drive.label),
      el('p',count+'건 저장 완료'+(waiting?' · '+waiting+'건 저장 대기':'')));
    if(drive.expires<Date.now()+8*86400000)box.append(el('p','현재 연결은 '+expiry(drive.expires).slice(0,10)+'까지예요. 기존 테스트 계정은 한 번 다시 연결하세요.'),btn('Google 다시 연결','outline',googleLogin))
  }
  const details=el('details');details.append(el('summary','자동 저장 안내'+(drive?' · 연결 해제':'')),
    el('p','이 브라우저의 확인서를 저장할 때 권한을 자동으로 갱신해요. 마지막 연결·저장 후 180일간 사용하지 않거나 Google 권한이 만료되면 다시 연결해 주세요. 연결이 끝나도 저장된 PDF는 내 Drive에 남아요.'));
  if(drive)details.append(btn('연결 해제','outline',()=>{
    if(confirm('앞으로 자동 저장하지 않습니다. 이미 저장된 PDF는 내 Drive에 남아요.'))submit({action:'disconnect'},'연결을 해제했어요.')
  }));
  box.append(details)
}
function emailStep(section){
  let cooldown=0;
  const address=el('input'),code=el('input'),result=el('small');
  result.setAttribute('role','status');
  address.type='email';address.required=true;address.autocomplete='email';address.inputMode='email';
  address.maxLength=254;address.placeholder='name@company.co.kr';address.autocapitalize='none';address.spellcheck=false;
  address.setAttribute('aria-label','기관 이메일 주소');
  code.type='text';code.inputMode='numeric';code.autocomplete='one-time-code';code.maxLength=6;
  code.placeholder='인증번호 6자리';code.setAttribute('aria-label','인증번호 6자리');
  const hint=el('small','본인이 사용하는 업무 메일을 입력하세요. Google 계정이 없어도 돼요.');
  const send=btn('인증번호 받기','primary',async()=>{
    address.value=address.value.trim();
    if(!address.reportValidity())return;
    if(Date.now()<cooldown)return;
    send.disabled=address.disabled=true;result.textContent='인증번호를 보내고 있어요.';
    try{
      const res=await call({action:'sendPin',email:address.value});
      pinReady=true;code.value='';showCode();code.focus();
      result.textContent='인증번호를 보냈어요. 메일이 없으면 스팸함도 확인해 주세요.';
      cooldown=res.retryAt-offset;
      function tick(){
        if(!section.isConnected)return;
        const n=Math.ceil((cooldown-Date.now())/1000);
        send.textContent=n>0?'다시 받기 · '+n+'초':'인증번호 다시 받기';
        send.disabled=n>0;
        if(n>0)setTimeout(tick,1000)
      }
      tick()
    }catch(e){result.textContent=e.message;send.disabled=false}
    finally{address.disabled=false}
  });
  const confirmPin=btn('인증번호 확인','primary',async()=>{
    if(!/^\d{6}$/.test(code.value)){result.textContent='숫자 6자리를 입력하세요.';code.focus();return}
    confirmPin.disabled=true;send.disabled=true;result.textContent='번호를 확인하고 있어요.';
    try{
      verified=await call({action:'verifyPin',pin:code.value});pinReady=false;render();
      setTimeout(()=>{if(!done){verified=null;refresh(true);announce('15분이 지나 다시 인증이 필요해요.',true)}},900000)
    }catch(e){result.textContent=e.message;code.select();confirmPin.disabled=false;send.disabled=Date.now()<cooldown}
  });
  const edit=btn('주소 바꾸기','plain',()=>{showAddress();result.textContent='';address.focus()});
  function showCode(){
    hint.textContent=(address.value?address.value+' · ':'받은 메일 확인 · ')+'10분 이내에 입력하세요. 5회 오류 시 만료돼요.';
    address.hidden=true;code.hidden=confirmPin.hidden=edit.hidden=false;
    send.className='plain';send.hidden=!address.value
  }
  function showAddress(){
    hint.textContent='본인이 사용하는 업무 메일을 입력하세요. Google 계정이 없어도 돼요.';
    address.hidden=send.hidden=false;send.className='primary';
    code.hidden=confirmPin.hidden=edit.hidden=true;
    if(Date.now()>=cooldown)send.textContent='인증번호 받기'
  }
  for(const f of [address,code])f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();(f===address?send:confirmPin).click()}};
  section.append(hint,address,code,confirmPin,result,send,edit);
  if(pinReady)showCode();else showAddress()
}
function decision(r){
  const node=$('#decision').content.firstElementChild.cloneNode(true);
  const check=node.querySelector('input'),approve=node.querySelector('.approve'),reason=node.querySelector('textarea');
  const base={id:r.id,version:r.version};
  const section=el('div','','reviewer');
  if(ticket.startsWith('g2')){
    section.append(el('h3',verified?'이메일 확인 완료':'담당자 이메일 확인'+(r.mailRequired?'':' · 선택')));
    if(verified)section.append(el('strong',verified.mail));
    else{
      emailStep(section);
      section.append(btn('Google 계정으로 확인하기','outline',googleLogin))
    }
  }
  section.append(el('small','발송에는 Google 메일 서비스를 사용해요. 확인서에는 이메일 전체 대신 확인 방식·도메인·시각이 남아요. 서버 기록은 요청 후 30일, PDF는 각자 삭제할 때까지 보관돼요. 기관 권한은 별도 확인이 필요해요.'));
  node.prepend(section);
  check.parentElement.replaceChildren(check,el('span','강의 내용과 시간이 맞으며 위 기록의 보관과 대조에 동의합니다.'));
  check.disabled=r.mailRequired&&!verified;
  node.onchange=()=>approve.disabled=!check.checked||check.disabled;
  approve.textContent='확인서 무료 발급';
  approve.onclick=()=>{
    if(approve.disabled)return;
    submit({...base,action:'approve',confirmed:check.checked,proof:verified?.proof,witness:{unit:'미기재',duty:'담당자',alias:'이름 미기재',consent:check.checked,archive:true,wholeFile:1}},'발급 완료')
  };
  reason.oninput=()=>reason.setCustomValidity('');
  node.querySelector('.return').onclick=()=>{
    if(!reason.value.trim()){reason.setCustomValidity('수정할 내용을 적어 주세요.');reason.reportValidity();return}
    submit({...base,action:'return',note:reason.value.trim()},'수정 요청 완료')
  };
  return node
}
function teacherHome(){
  if(phone)drivePanel();
  const count=items.filter(x=>x.status==='approved').length;
  $('#teachHint').textContent='받은 확인서 '+count+'건 · 요청 링크만 공유하세요.';
  $('#compose').textContent='확인서 받기';
  if(!$('#shelf')){
    const shelf=el('div','','tools');shelf.id='shelf';
    shelf.append(btn('받은 확인서','outline',()=>{$('#filter').value='approved';render()}),
      btn('전체 보기','plain',()=>{$('#filter').value='';render()}),anchor('확인번호 대조',verifyURL('verify'),'plain'));
    $('#teacher .hero').after(shelf);
    $('#teacher').append(anchor('보관한 확인서 대조',verifyURL('archive'),'archiveLink'));
    if(phone)$('#teacher').append(el('p','이 브라우저에서만 내역이 열려요. 이 주소를 즐겨찾기하세요. 비공개 모드나 사이트 데이터 삭제 시 접근할 수 없어요.','remember'))
  }
}
async function copyValue(value,button){
  try{await navigator.clipboard.writeText(value);button.textContent='복사했어요'}
  catch{const f=el('textarea');f.readOnly=true;f.value=value;button.after(f);f.focus();f.select()}
}
function verifyScreen(code){
  done=true;$('#sync').hidden=true;$('#role').textContent='기록 대조';
  const gate=$('#gate');gate.replaceChildren(el('h1','강의확인서 대조'),el('p','확인서의 번호로 발급 당시 기록을 확인해요. 신원·기관 권한은 미인증이에요.'));
  const label=el('label','확인번호'),field=el('input'),out=el('section','','lookup');
  field.maxLength=26;field.autocomplete='off';field.spellcheck=false;label.append(field);
  const run=btn('기록 대조하기','primary',async()=>{
    const value=field.value.trim().toLowerCase();
    if(!/^v[012][0-9a-f]{24}$/.test(value)){out.textContent='확인번호 26자리를 확인하세요.';return}
    out.textContent='확인하고 있어요.';run.disabled=true;
    try{
      const {record:x}=await call({action:'verify'},value);
      out.replaceChildren(el('h2','발급 기록이 있어요'),el('h3',x.course),el('p',x.org+' · '+x.version+'판 · '+x.total+'분'));
      for(const row of x.rows)out.append(el('p',row.date+'　'+row.start+' – '+row.end+'　휴게 '+row.pause+'분'));
      out.append(el('p',x.unit+' · '+x.duty+' · '+stamp(x.stamp)+' 확인'),el('strong',(x.mail||'링크 확인')+' · 신원 및 기관 권한 미인증'),el('p','위 정보와 받은 문서를 직접 비교하세요. 파일 원본 여부는 보증하지 않아요.'),el('small',expiry(x.purge)+'까지 조회 가능'))
    }catch(e){out.textContent=[403,410].includes(e.status)?'번호가 다르거나 조회가 종료됐어요. 발급자에게 확인하세요.':e.message}
    finally{run.disabled=false}
  });
  gate.append(label,run,out);
  gate.append(anchor('기한이 지났나요? 보관한 확인서 대조',verifyURL('archive'),'archiveLink'));
  if(code!=='verify'){field.value=code;run.click()}
}
function fileTools(files,archive=false){
  const box=el('div','','fileTools'),report=el('p');report.setAttribute('role','status');
  const subject='[강사사인 시연용] '+files.map(f=>f.name.split('_')[0]).join(' · ');
  const message='안녕하세요. 요청하신 시연용 서류를 첨부합니다. 공식 제출용으로 사용할 수 없습니다.';
  if(archive){
    const drive=btn('Google Drive에 보관하기','primary',async()=>{
      try{
        if(!navigator.share||!navigator.canShare?.({files}))throw Error();
        await navigator.share({files});
        report.textContent='Drive에서 계정과 폴더를 선택하고 파일이 저장됐는지 확인하세요.'
      }catch(e){
        report.textContent=e.name==='AbortError'?'공유를 취소했어요.':'아래 PDF 저장 버튼으로 파일을 받은 다음 Drive 앱의 + 메뉴에서 업로드하세요.'
      }
    });
    box.append(drive,el('p','공유 목록에서 Drive를 선택하세요. 보이지 않으면 PDF를 저장하고 Drive 앱에서 올려 주세요. 내 계정에 비공개로 보관하세요.'))
  }
  const share=btn('PDF 공유 · 메일로 보내기','primary',async()=>{
    try{
      if(!navigator.share||!navigator.canShare?.({files}))throw Error();
      await navigator.share({files,title:subject,text:message});
      report.textContent='메일 앱에서 받는 사람과 첨부를 확인하고 전송하세요. 수신 여부는 메일함에서 확인해 주세요.'
    }catch(e){report.textContent=e.name==='AbortError'?'공유를 취소했어요.':'이 브라우저에서는 파일 공유가 어려워요. 아래 PDF를 저장하고 메일 앱에서 첨부하세요.'}
  });
  box.append(share,el('small','공유 목록에서 메일 앱을 골라 주소를 입력하고 보내세요. 카톡에서도 PDF를 전달할 수 있어요.'),report);
  for(const file of files){
    const dl=btn(file.name+' 저장','outline',()=>{
      const url=URL.createObjectURL(file),a=anchor('저장',url);a.download=file.name;a.target='_blank';a.rel='noopener';document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),90000)
    });
    box.append(dl)
  }
  const manual=el('details');manual.append(el('summary','파일 공유가 안 될 때'),el('p','위 파일을 저장한 뒤 메일에 직접 첨부해 주세요. 아래 버튼은 주소와 본문만 채워요.'));
  const addr=el('input'),label=el('label','받는 사람');addr.type='email';addr.required=true;addr.placeholder='name@example.org';label.append(addr);
  manual.append(label,btn('메일 앱 열기 · 직접 첨부','outline',()=>{
    if(addr.reportValidity())location.href='mailto:'+encodeURIComponent(addr.value)+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message)
  }));
  box.append(manual);return box
}
function issuedPanel(r,teacher,receiptPDF){
  const box=el('section','','issued');
  if(r.witness){
    const w=r.witness;
    box.append(el('strong',w.mail||'링크 확인 · 이메일 미인증'),el('p',stamp(w.stamp)+' 확인 · '+r.version+'판'),el('small',(w.unit==='미기재'?'':w.alias+' · '+w.unit+' · '+w.duty+' · ')+'본인 및 기관 권한 미인증'))
    const saved=teacher&&drive?.files.find(f=>f.id===r.id);
    if(saved?.file){
      const a=anchor('내 Drive에서 확인서 열기','https://drive.google.com/file/d/'+encodeURIComponent(saved.file)+'/view','archiveLink');
      a.target='_blank';a.rel='noopener noreferrer';box.append(a)
    }else if(saved)box.append(el('p',drive.error?'Drive 재연결이 필요해요.':saved.tries?'자동 저장 재시도 중':'Drive에 저장 중…'))
  }else box.append(el('p','이전 확인 내역 · 확인자 정보 없음'));
  const actionsArea=el('div');
  const make=btn('강의확인서 PDF 받기','primary',async()=>{
    make.disabled=true;
    try{
      const pdf=r.wholeFile===1?(receiptPDF||(await call({action:'document',id:r.id,version:r.version})).document):null;
      if(r.wholeFile===1&&!pdf)throw Error();
      const file=pdf?new File([unpack(pdf)],'강의확인서_'+r.data.rows[0].date+'_'+r.id+'-'+r.version+'_시연용.pdf',{type:'application/pdf'}):mobilePDF(proofName,r,[],{},'');
      actionsArea.replaceChildren(fileTools([file],true));make.hidden=true
    }catch{actionsArea.textContent='PDF를 가져오지 못했어요. 연결을 확인하고 다시 시도하세요.'}
    finally{make.disabled=false}
  });
  box.append(make,actionsArea);
  box.append(el('p',r.wholeFile?'원본 PDF 전체와 발급 기록을 대조할 수 있어요. 기관 발급 권한과 제3자 승인 여부는 확인되지 않았어요.':r.seal?'이전 양식 · PDF 속 발급 기록만 대조할 수 있어요.':'기존 양식 · 장기 대조용 기록은 포함되지 않아요.','remember'));
  if(r.seal)box.append(anchor('보관한 확인서 대조',verifyURL('archive'),'archiveLink'));
  if(r.lookup){
    const details=el('details');details.append(el('summary','확인번호와 QR로 기록 대조'),el('p',r.lookup),el('small',expiry(r.purge)+'까지 · 대조 링크는 제출처에만 보내세요.'));
    const open=anchor('기록 보기',verifyURL(r.lookup),'outline');open.target='_blank';open.rel='noreferrer';
    const copy=btn('대조 링크 복사','outline',()=>copyValue(verifyURL(r.lookup),copy));
    const qr=el('img');qr.alt='발급 기록 대조 QR';qr.width=180;qr.height=180;
    const matrix=qrcode(0,'M');matrix.addData(verifyURL(r.lookup));matrix.make();
    qr.src=matrix.createDataURL(6,24);
    const save=anchor('QR 저장',qr.src,'outline');save.download='EduSeal-QR.gif';
    details.append(qr,el('small','QR을 받은 사람은 이 기록을 볼 수 있습니다.'),open,copy,save);
    if(teacher)details.append(btn('대조 링크 폐기','plain',()=>{if(confirm('이 확인번호로는 더 이상 대조할 수 없어요. 폐기할까요?'))submit({action:'withdraw',id:r.id,version:r.version,confirmed:true},'대조 링크를 폐기했어요.')}));
    box.append(details)
  }else if(r.witness)box.append(el('p','대조 링크가 폐기됐어요.'));
  if(teacher)box.append(extraDocuments(r));
  return box
}
function extraDocuments(r){
  const details=el('details');details.append(el('summary','이력서·계획서가 필요할 때'));
  details.ontoggle=()=>{
    if(!details.open||details.childElementCount>1)return;
    const savedKey='lecture-plan:'+ticket.slice(-16)+':'+r.id;
    let previous={};try{previous=JSON.parse(localStorage.getItem(savedKey)||'{}')}catch{}
    const check=(name,parent,checked=false)=>{
      const node=el('label','','check'),input=el('input');input.type='checkbox';input.checked=checked;
      node.append(input,el('span',name));parent.append(node);return input
    };
    const resume=check('최신 강사이력서',details),history=el('div');details.append(history);
    history.append(el('small','같은 강사 표시명의 이력을 최근순으로 정리했어요. 내 강의만 선택해 주세요.'));
    const intro=el('input');intro.placeholder='한 줄 소개 (선택)';intro.maxLength=160;intro.value=previous.intro||'';
    intro.setAttribute('aria-label','한 줄 소개');history.append(intro);
    const seen=new Set(),list=[];
    for(const x of items.filter(x=>x.status==='approved'&&x.data.teacher===r.data.teacher).sort((a,b)=>(b.data.rows.at(-1).date+b.data.rows.at(-1).end).localeCompare(a.data.rows.at(-1).date+a.data.rows.at(-1).end))){
      const key=JSON.stringify(x.data);
      if(seen.has(key))continue;
      seen.add(key);list.push([x,check(x.data.rows.at(-1).date+' · '+x.data.course+' · '+x.data.org,history,true)])
    }
    const plan=check('강의계획서',details),fields=el('div'),controls={};
    details.append(fields);
    const defaults={title:r.data.course,duration:r.data.total+'분',audience:'입문자',goal:'강의 내용을 실습으로 익힙니다.',outline:'도입과 사례 소개\n개별 실습과 피드백\n마무리와 질의응답'};
    for(const [key,label] of planLabels){
      const control=el(key==='outline'||key==='goal'?'textarea':'input'),l=el('label',label);
      control.value=previous[key]||defaults[key];control.required=true;control.maxLength=key==='outline'?500:100;
      l.append(control);fields.append(l);controls[key]=control
    }
    const out=el('div');
    const sync=()=>{history.hidden=!resume.checked;fields.hidden=!plan.checked;out.replaceChildren()};
    sync();details.oninput=sync;
    details.append(btn('선택한 서류 준비','outline',()=>{
      const selected=list.filter(([,input])=>input.checked).map(([x])=>x);
      if(resume.checked&&!selected.length){out.textContent='이력을 한 건 이상 선택하세요.';return}
      const data={intro:intro.value.trim()};
      for(const [key,input] of Object.entries(controls)){
        data[key]=input.value.trim();
        if(plan.checked&&!data[key]){out.textContent='계획서 내용을 확인해 주세요.';input.focus();return}
      }
      const files=[];
      if(resume.checked)files.push(mobilePDF('강사이력서',r,selected,data,data.intro));
      if(plan.checked)files.push(mobilePDF('강의계획서',r,[],data,''));
      if(!files.length){out.textContent='서류를 선택해 주세요.';return}
      try{localStorage.setItem(savedKey,JSON.stringify(data))}catch{}
      out.replaceChildren(fileTools(files))
    }),out)
  };
  return details
}


function render(){
  const admin=role==='admin';
  $('#listTitle').textContent=admin?'전체 요청':role==='office'?'검토할 강의':'내 확인서';
  if(role==='office'){
    $('#filter').hidden=true;$('#officeHint').textContent='회원가입이 필요 없습니다. '+expiry(items[0].expires)+'까지 (한국 시간)'
  }
  if(admin){
    const stats=$('#stats');stats.replaceChildren();
    for(const k of ['pending','returned','approved']){
      const stat=el('div',states[k]);stat.append(el('b',items.filter(i=>i.status===k).length+'건'));stats.append(stat)
    }
  }
  $('#compose').hidden=!form.hidden;
  if(role==='teacher')teacherHome();
  const filter=$('#filter').value;
  const selected=items.filter(r=>!filter||r.status===filter).sort((a,b)=>b.events.at(-1).stamp.localeCompare(a.events.at(-1).stamp)||b.id-a.id);
  const records=$('#records');
  records.replaceChildren(...selected.map(card));
  if(!selected.length)records.append(el('p','아직 표시할 요청이 없습니다.','empty'))
}
$('#filter').onchange=render;
$('#sync').onclick=()=>{announce();refresh(true)};
window.addEventListener('hashchange',()=>location.reload());
window.addEventListener('pageshow',e=>{if(e.persisted)refresh(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
if(window.top===window.self&&fragment==='archive'){
  done=true;$('#sync').hidden=true;$('#role').textContent='장기 보관';document.body.className='reader';
  archiveView($('#gate'));
  $('#gate').append(anchor('확인서 받기',publicURL(),'archiveLink'))
}else if(window.top===window.self && (fragment==='verify'||/^v[012][a-f0-9]{24}$/.test(fragment))){
  verifyScreen(fragment)
}else if(window.top!==window.self||!role||!(/^(?:[tgm][01]|g2)[a-f0-9]{48}$/).test(ticket)&&!phone){
  finish('강의확인서 무료 발급','담당자는 카톡으로 받은 링크 전체를 열어 주세요. 강사는 기본 브라우저에서 시작하세요.');
  $('#gate').append(anchor('휴대폰으로 확인서 받기',publicURL(),'primary'),anchor('확인번호 대조',verifyURL('verify'),'plain'));
  $('#gate').append(anchor('보관한 확인서 대조',verifyURL('archive'),'archiveLink'));
  if(phone)$('#gate').append(el('p','브라우저 저장소를 허용한 다음 다시 열어 주세요.'))
}else{
  document.body.className=role;
  $('#role').textContent={teacher:'강사',office:'기관 담당자',admin:'관리자'}[role]+' · 무료 시연';
  startScreen()
}
