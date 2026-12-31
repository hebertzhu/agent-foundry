import { icon as i } from '../web/icons.mjs'
export function ticket(t) {
  return `
      <div class="stage">
        <div class="illustration">
          <div id="scene"></div>
          <div id="pass" class="pass">
            <div class="ticket-main">
              <div><b>WAVE<span>LIVE</span></b><small>OPEN AIR / 2026</small></div>
              <svg aria-hidden="true" class="print" viewBox="0 0 600 225" preserveAspectRatio="none">${Array.from({ length: 39 }, (_, k) => `<path d="M-30 ${202 - k * 5}C120 ${294 - k * 6} 175 ${-80 + k * 6} 309 ${115 + k * 2.2}S498 ${-122 + k * 7} 620 ${41 + k * 5}"/>`).join('')}</svg>
              <div class="owner"><span>${t('TICKET HOLDER', '持票人')}</span><b id="owner">${t('Lin', '小林')}</b></div>
            </div>
            <div class="ticket-end"><small>${t('SEAT', '座位')}</small><strong>A12</strong><span></span></div>
          </div>
          <div class="queue"><div>${t('Waitlist', '候补队列')}</div><div id="queue">${t('Mia → Mia → Noah', '小米 → 小米 → 阿诺')}</div></div>
        </div>
        <div class="playground">
          <div class="stepper" id="steps" aria-hidden="true"><span class="on">${t('Compare', '试做')}</span>${i('chevron-right', 15)}<span>${t('Repair', '修复')}</span>${i('chevron-right', 15)}<span>${t('Apply', '采用')}</span></div>
          <div id="demo-state" aria-live="polite" aria-atomic="true"></div>
          <div class="demo-buttons">
            <a class="primary" id="download-now" href="#download" hidden>${t('Get Arcbolt', '下载到本地')} ${i('arrow-down', 16)}</a>
            <button class="primary" id="next" type="button">${t('Compare two solutions', '对比两份方案')} ${i('arrow-right', 17)}</button>
            <button class="reset" id="restart" type="button" hidden>${i('rotate-ccw', 16)} ${t('Reset', '重来')}</button>
          </div>
          <small>${t('Two scripted implementations. The checks run here. No live AI call.', '预设两份代码，现场运行检查。网页不会调用模型。')}</small>
        </div>
      </div>
      <details class="source"><summary>${i('code-xml', 16)} ${t('Inspect the actual demo code', '查看示例的实际代码')} ${i('chevron-down', 15)}</summary>
        <pre id="code"></pre></details>
`
}
