/* Renders the thermometer-style progress meter used on the home page cards
 * and on the project detail hero. */
function renderThermometer({ raised, target, supporters }, size = 'large') {
  const percent = target > 0 ? Math.min(100, Math.round((raised / target) * 100)) : 0;
  const money = (n) =>
    n.toLocaleString('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });

  return `
    <div class="thermometer thermometer--${size}">
      <div class="thermometer__track" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100">
        <div class="thermometer__fill" style="width:${percent}%"></div>
        <span class="thermometer__percent">${percent}%</span>
      </div>
      <div class="thermometer__stats">
        <strong>${money(raised)}</strong> pledged of <strong>${money(target)}</strong> target
        ${supporters !== undefined ? `<span class="thermometer__supporters">${supporters} supporter${supporters === 1 ? '' : 's'}</span>` : ''}
      </div>
    </div>
  `;
}
