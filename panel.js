const element = id => document.getElementById(id);
const stick = element('stick');
const action = element('action');
const boost = element('boost');
const panel = element('panel');
const screenButton = element('screen');
const full = document.fullscreenEnabled || document.webkitFullscreenEnabled;
screenButton.hidden = !full;
screenButton.onclick = async () => {
  const root = document.documentElement;
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    }
  } catch {
    screenButton.hidden = true;
  }
};
const updateScreen = () => {
  screenButton.textContent = document.fullscreenElement || document.webkitFullscreenElement ? '戻す' : '全画面';
};
document.addEventListener('fullscreenchange',updateScreen);
document.addEventListener('webkitfullscreenchange',updateScreen);
const controls = window.flightControls = {
  x:0,y:0,boost:false,command:'',
  display(score,guide,flying,finished,landing,home) {
    panel.hidden = false;
    element('score').textContent = score;
    element('guide').textContent = guide;
    action.hidden = flying && !landing;
    action.textContent = finished ? 'もう一度' : flying ? '着地' : '離陸';
    action.dataset.command = finished ? 'reset' : 'space';
    element('touch').hidden = !flying;
    boost.hidden = landing;
    element('tip').textContent = finished ? '' : !flying ? '金の輪を８つ巡り、灯台の島へ戻ろう' :
      home ? '白い円の上で高度15 m以下に下げて着地' :
      matchMedia('(pointer:coarse)').matches ? '' : 'A・D 旋回　 W・S 上昇と下降　 Shift 加速　 Space 着地';
  }
};
action.onclick = () => { controls.command = action.dataset.command; };
element('reset').onclick = () => { controls.command = 'reset'; };
function move(event) {
  if (!stick.hasPointerCapture(event.pointerId)) return;
  const box = stick.getBoundingClientRect();
  const scale = box.width * 0.32;
  const dx = event.clientX - box.left - box.width/2;
  const dy = event.clientY - box.top - box.height/2;
  const length = Math.max(scale,Math.hypot(dx,dy));
  controls.x = dx/length;
  controls.y = dy/length;
  stick.firstElementChild.style.transform = 'translate('+controls.x*scale+'px,'+controls.y*scale+'px)';
}
stick.onpointerdown = event => {
  stick.setPointerCapture(event.pointerId);
  move(event);
};
stick.onpointermove = move;
stick.onlostpointercapture = () => {
  controls.x = controls.y = 0;
  stick.firstElementChild.style.transform = '';
};
boost.onpointerdown = event => {
  boost.setPointerCapture(event.pointerId);
  controls.boost = true;
};
boost.onlostpointercapture = () => { controls.boost = false; };
window.addEventListener('blur', () => {
  stick.onlostpointercapture();
  boost.onlostpointercapture();
});
panel.addEventListener('click', () => element('canvas').focus());
