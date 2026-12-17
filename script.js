const CONFIG = {
  SHEET_ID:   "1kI9l8xlADlFFyFE0gidV-GXbkRfIsVwcZjEOVqTNJfE",
  SHEET_NAME: "Lancamentos",
};

let lancamentos = [];
let periodos = [];
let periodoAtivo = "";

function sl(s){ return (s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); }
function fmt(n){ return n.toLocaleString('pt-BR',{minimumFractionDigits:2, maximumFractionDigits:2}); }

async function carregar(){
  try {
    const url  = `https://docs.google.com/spreadsheets/d/${CONFIG.SHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(CONFIG.SHEET_NAME)}`;
    const res  = await fetch(url);
    const text = await res.text();
    const json = JSON.parse(text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\)/)[1]);
    const todasLinhas = json.table.rows || [];
    // Pular linha 1 (cabeçalhos) e linha 2 (exemplo), igual ao padrão das outras páginas
    const rows = todasLinhas.slice(2);
    const v = (row, i) => row.c[i] ? (row.c[i].f || row.c[i].v || "") : "";

    lancamentos = rows.map(row => ({
      data:      v(row,0),
      descricao: v(row,1),
      categoria: v(row,2),
      valor:     parseFloat(String(v(row,3)).replace(/\./g,'').replace(',', '.')) || 0,
      periodo:   v(row,4) || "Geral",
    })).filter(l => String(l.descricao||"").trim() !== "");

    periodos = [...new Set(lancamentos.map(l => l.periodo))];
    periodoAtivo = periodos[0] || "";

    atualizarContadores();
    montarTabs();
    renderizar();
    document.getElementById("fin-status").textContent = "Atualizado em " + new Date().toLocaleString('pt-BR');
  } catch(e) {
    console.error(e);
    document.getElementById("fin-body").innerHTML =
      `<tr><td colspan="4">⚠️ Não foi possível carregar os dados da planilha.</td></tr>`;
    const st = document.getElementById("fin-status");
    st.textContent = "Verifique o SHEET_ID, o nome da aba (" + CONFIG.SHEET_NAME + ") e se o compartilhamento está como \"Qualquer pessoa com o link\".";
    st.classList.add("erro");
  }
}

function atualizarContadores(){
  const receitas = lancamentos.filter(l=>l.valor>0).reduce((a,l)=>a+l.valor,0);
  const despesas = lancamentos.filter(l=>l.valor<0).reduce((a,l)=>a+l.valor,0);
  const saldo    = receitas + despesas;

  document.getElementById("cnt-receitas").textContent = "R$ " + fmt(receitas);
  document.getElementById("cnt-despesas").textContent = "R$ " + fmt(Math.abs(despesas));
  document.getElementById("cnt-periodos").textContent = String(periodos.length).padStart(2,"0");

  const saldoEl = document.getElementById("cnt-saldo");
  const labelEl = document.getElementById("label-saldo-geral");
  const iconeEl = document.getElementById("icone-saldo-geral");
  saldoEl.textContent = "R$ " + fmt(Math.abs(saldo));
  saldoEl.classList.toggle("positivo", saldo >= 0);
  saldoEl.classList.toggle("negativo", saldo < 0);
  labelEl.textContent = saldo >= 0 ? "Saldo atual (superávit)" : "Saldo atual (déficit)";
  iconeEl.style.background = saldo >= 0 ? "#DCFCE7" : "#FEE2E2";
  iconeEl.style.color      = saldo >= 0 ? "#14532D" : "#991B1B";
}

function montarTabs(){
  const tabsEl = document.getElementById("tabs");
  tabsEl.innerHTML = periodos.map(p =>
    `<button class="tab${p===periodoAtivo?' ativa':''}" onclick="selecionarPeriodo('${p.replace(/'/g,"\\'")}')">${p}</button>`
  ).join('');
}

function selecionarPeriodo(p){
  periodoAtivo = p;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('ativa', t.textContent===p));
  renderizar();
}

function renderizar(){
  const linhas = lancamentos.filter(l => l.periodo === periodoAtivo);
  const body = document.getElementById("fin-body");
  body.innerHTML = linhas.map(l => {
    const cls   = l.valor >= 0 ? 'receita' : 'despesa';
    const sinal = l.valor >= 0 ? '+' : '';
    return `<tr class="${cls}"><td>${l.data}</td><td>${l.descricao}</td><td>${l.categoria}</td><td class="val">${sinal}${fmt(l.valor)}</td></tr>`;
  }).join('') || '<tr><td colspan="4">Nenhum lançamento neste período.</td></tr>';

  const receitas = linhas.filter(l=>l.valor>0).reduce((a,l)=>a+l.valor,0);
  const despesas = linhas.filter(l=>l.valor<0).reduce((a,l)=>a+l.valor,0);
  const saldo    = receitas + despesas;

  document.getElementById("sum-receitas").textContent = 'R$ ' + fmt(receitas);
  document.getElementById("sum-despesas").textContent = 'R$ ' + fmt(Math.abs(despesas));

  const saldoEl = document.getElementById("sum-saldo");
  const labelEl = document.getElementById("label-saldo");
  const itemEl  = document.getElementById("item-saldo");
  saldoEl.textContent = 'R$ ' + fmt(Math.abs(saldo));
  labelEl.textContent = saldo >= 0 ? 'Superávit' : 'Déficit';
  itemEl.classList.toggle('positivo', saldo >= 0);
  itemEl.classList.toggle('negativo', saldo < 0);
}

carregar();
