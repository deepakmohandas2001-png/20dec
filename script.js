/* BusinessOS demo app. Data is kept in one state object and persisted to LocalStorage. */
(() => {
  "use strict";
  const STORAGE_KEY = "businessos-data-v1";
  const SETTINGS_KEY = "businessos-settings-v1";
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => [...root.querySelectorAll(sel)];
  const iso = (offset=0) => { const d=new Date(); d.setDate(d.getDate()+offset); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
  const ago = n => iso(-n);
  const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2,7)}`;
  const escapeHtml = s => String(s ?? "").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:settings.currency||"INR",maximumFractionDigits:0}).format(Number(n)||0);
  const fmtDate = d => d ? new Date(`${d}T00:00:00`).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}) : "—";
  const sum = (arr,fn=x=>x) => arr.reduce((a,x)=>a+(Number(fn(x))||0),0);
  const demoData = () => ({
    sales:[
      {id:uid(),date:ago(0),customer:"Aster Manufacturing",product:"Automation setup",amount:48000,status:"Paid",category:"Services"},
      {id:uid(),date:ago(1),customer:"Bluebird Cafe",product:"Monthly support",amount:12000,status:"Paid",category:"Services"},
      {id:uid(),date:ago(2),customer:"Northstar Traders",product:"Starter package",amount:18500,status:"Pending",category:"Products"},
      {id:uid(),date:ago(4),customer:"Greenline Clinic",product:"Workflow audit",amount:24000,status:"Paid",category:"Services"},
      {id:uid(),date:ago(6),customer:"Kochi Foods",product:"Software license",amount:9000,status:"Paid",category:"Products"},
      {id:uid(),date:ago(10),customer:"Coastal Stays",product:"Consulting",amount:32000,status:"Paid",category:"Services"},
      {id:uid(),date:ago(17),customer:"Metro Supplies",product:"Annual plan",amount:55000,status:"Paid",category:"Products"},
      {id:uid(),date:ago(24),customer:"Lotus Wellness",product:"Setup fee",amount:15000,status:"Refunded",category:"Services"}
    ],
    transactions:[
      {id:uid(),date:ago(0),type:"expense",category:"Software",description:"Monthly software tools",amount:4200},
      {id:uid(),date:ago(1),type:"expense",category:"Operations",description:"Office and supplies",amount:2800},
      {id:uid(),date:ago(3),type:"income",category:"Consulting",description:"Consulting project payment",amount:18000},
      {id:uid(),date:ago(5),type:"expense",category:"Marketing",description:"Campaign spend",amount:3500},
      {id:uid(),date:ago(9),type:"income",category:"Other",description:"Training workshop",amount:8500},
      {id:uid(),date:ago(14),type:"expense",category:"Travel",description:"Client visit travel",amount:2400},
      {id:uid(),date:ago(20),type:"income",category:"Consulting",description:"Process review",amount:12000},
      {id:uid(),date:ago(26),type:"expense",category:"Software",description:"Annual tool renewal",amount:6000}
    ],
    leads:[
      {id:uid(),name:"Ananya Menon",company:"Harbor Health",contact:"ananya@example.com",source:"Website",status:"Qualified",date:ago(0)},
      {id:uid(),name:"Rahul Nair",company:"Spice Route Cafe",contact:"+91 98765 43210",source:"Instagram",status:"New",date:ago(1)},
      {id:uid(),name:"Meera Thomas",company:"Coastal Stays",contact:"meera@example.com",source:"Referral",status:"Converted",date:ago(2)},
      {id:uid(),name:"Arjun Pillai",company:"Prime Components",contact:"+91 91234 56780",source:"Direct Outreach",status:"Contacted",date:ago(4)},
      {id:uid(),name:"Neha Das",company:"Urban Wellness",contact:"neha@example.com",source:"Facebook",status:"Qualified",date:ago(7)},
      {id:uid(),name:"Vivek Kumar",company:"Brightline Retail",contact:"vivek@example.com",source:"Website",status:"Lost",date:ago(12)},
      {id:uid(),name:"Diya Joseph",company:"Evergreen Foods",contact:"+91 99887 77665",source:"Instagram",status:"New",date:ago(19)}
    ],
    tasks:[
      {id:uid(),title:"Review monthly sales report",assignee:"Anjali",due:iso(1),priority:"High",status:"In Progress"},
      {id:uid(),title:"Follow up with qualified leads",assignee:"Rahul",due:iso(0),priority:"High",status:"Pending"},
      {id:uid(),title:"Prepare campaign content",assignee:"Meera",due:iso(2),priority:"Medium",status:"Pending"},
      {id:uid(),title:"Update client onboarding guide",assignee:"Arjun",due:ago(1),priority:"High",status:"Completed"},
      {id:uid(),title:"Reconcile supplier invoices",assignee:"Anjali",due:iso(3),priority:"Low",status:"Pending"},
      {id:uid(),title:"Send proposal to Harbor Health",assignee:"Rahul",due:iso(0),priority:"Medium",status:"In Progress"}
    ],
    operations:[
      {id:uid(),title:"Client onboarding",owner:"Anjali",due:iso(1),priority:"High",status:"In Progress"},
      {id:uid(),title:"Website content delivery",owner:"Meera",due:ago(1),priority:"Medium",status:"Delayed"},
      {id:uid(),title:"Monthly reporting",owner:"Rahul",due:iso(2),priority:"Low",status:"Pending"},
      {id:uid(),title:"Workflow audit delivery",owner:"Arjun",due:ago(2),priority:"High",status:"Completed"},
      {id:uid(),title:"Campaign setup",owner:"Meera",due:iso(4),priority:"Medium",status:"Pending"}
    ],
    employees:[
      {id:uid(),name:"Anjali Menon",department:"Finance",role:"Finance Executive",attendance:"Present",assigned:2},
      {id:uid(),name:"Rahul Nair",department:"Sales",role:"Sales Executive",attendance:"Present",assigned:2},
      {id:uid(),name:"Meera Thomas",department:"Marketing",role:"Marketing Associate",attendance:"On Leave",assigned:1},
      {id:uid(),name:"Arjun Pillai",department:"Operations",role:"Operations Lead",attendance:"Present",assigned:1}
    ]
  });
  let state, settings, charts={}, editing=null, currentPage="overview", toastTimer;
  try { state=JSON.parse(localStorage.getItem(STORAGE_KEY)) || demoData(); } catch { state=demoData(); }
  try { settings=JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {currency:"INR",businessName:"My Business"}; } catch { settings={currency:"INR",businessName:"My Business"}; }
  function persist(){ localStorage.setItem(STORAGE_KEY,JSON.stringify(state)); localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings)); }
  function toast(msg){ const el=$("#toast"); el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600); }
  function dateInRange(date,range){
    if(!date)return false; const d=new Date(`${date}T00:00:00`), now=new Date();now.setHours(0,0,0,0);
    if(range==="all")return true;if(range==="today")return d.getTime()===now.getTime();
    if(range==="month")return d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth();
    const days=Number(range);const start=new Date(now);start.setDate(start.getDate()-(days-1));return d>=start&&d<=now;
  }
  function selectedRange(){return $("#dateRange")?.value||"7";}
  function rangeData(arr,field="date"){return arr.filter(x=>dateInRange(x[field],selectedRange()));}
  function allIncome(){return sum(state.sales.filter(s=>s.status!=="Refunded"),s=>s.amount)+sum(state.transactions.filter(t=>t.type==="income"),t=>t.amount);}
  function expenses(){return sum(state.transactions.filter(t=>t.type==="expense"),t=>t.amount);}
  function totalIncomeForRange(){return sum(rangeData(state.sales).filter(s=>s.status!=="Refunded"),s=>s.amount)+sum(rangeData(state.transactions).filter(t=>t.type==="income"),t=>t.amount);}
  function totalExpensesForRange(){return sum(rangeData(state.transactions).filter(t=>t.type==="expense"),t=>t.amount);}
  function kpiCard(label,value,icon,sub="",trend="neutral"){return `<article class="kpi-card"><div class="kpi-top"><span class="kpi-label">${label}</span><span class="kpi-icon">${icon}</span></div><div class="kpi-value">${value}</div><div class="kpi-foot"><span class="trend ${trend}">${trend==="up"?"↗":trend==="down"?"↘":"•"} ${sub||"Demo metric"}</span></div></article>`;}
  function miniKpi(label,value){return `<div class="mini-kpi"><span>${label}</span><strong>${value}</strong></div>`;}
  function badge(status){const cls=String(status||"").toLowerCase().replace(/\s+/g,"-");return `<span class="badge ${escapeHtml(cls)}">${escapeHtml(status||"—")}</span>`;}
  function empty(msg="No records found"){return `<div class="empty-state"><strong>${msg}</strong>Try adding a record or changing your filters.</div>`;}
  function table(headers,rows,emptyMsg){if(!rows.length)return empty(emptyMsg);return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;}
  function actions(type,id,extra=""){return `<div class="actions">${extra}<button class="action-btn" data-edit="${type}" data-id="${id}">Edit</button><button class="action-btn danger" data-delete="${type}" data-id="${id}">Delete</button></div>`;}
  function renderOverview(){
    const sales=rangeData(state.sales).filter(s=>s.status!=="Refunded"), income=totalIncomeForRange(), expense=totalExpensesForRange(), profit=income-expense, leads=rangeData(state.leads), completed=state.tasks.filter(t=>t.status==="Completed").length;
    const previousRange=selectedRange()==="today"?null:rangeDataPrevious(state.sales,selectedRange());
    const comparison=previousRange===null?"No comparison":previousRange.length?`${previousRange.length} previous-period orders`:"Insufficient history";
    $("#overviewKpis").innerHTML=[
      kpiCard("Total Revenue",money(income),"↗",comparison,"neutral"),
      kpiCard("Total Expenses",money(expense),"↘","Recorded expenses","neutral"),
      kpiCard("Net Profit",money(profit),"◈",profit>=0?"Positive balance":"Expenses exceed income",profit>=0?"up":"down"),
      kpiCard("Sales",sales.length,"▤",`${state.sales.length} all-time orders`,"neutral"),
      kpiCard("New Leads",leads.length,"◎",`${state.leads.filter(l=>l.status==="Qualified").length} qualified overall`,"neutral"),
      kpiCard("Tasks Completed",`${completed}/${state.tasks.length}`,"✓",state.tasks.length?`${Math.round(completed/state.tasks.length*100)}% of all tasks`:"No tasks yet","neutral")
    ].join("");
    drawOverviewCharts();renderRecent();
  }
  function rangeDataPrevious(arr,range){if(range==="all")return [];let days=range==="month"?new Date().getDate():Number(range);if(!days)return [];const now=new Date();now.setHours(0,0,0,0);const end=new Date(now);end.setDate(end.getDate()-(range==="month"?new Date().getDate():days));const start=new Date(end);start.setDate(start.getDate()-days+1);return arr.filter(x=>{const d=new Date(`${x.date}T00:00:00`);return d>=start&&d<=end;});}
  function destroyChart(id){if(charts[id]){charts[id].destroy();delete charts[id];}}
  function makeChart(id,config){const canvas=$("#"+id);if(!canvas||!window.Chart)return;destroyChart(id);charts[id]=new Chart(canvas,config);}
  const chartDefaults={responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{usePointStyle:true,boxWidth:7,font:{family:"Inter",size:10},color:"#64748b"}},tooltip:{backgroundColor:"#0f172a",padding:10,cornerRadius:8}},scales:{x:{grid:{display:false},ticks:{color:"#94a3b8",font:{size:10}}},y:{beginAtZero:true,grid:{color:"#f1f5f9"},ticks:{color:"#94a3b8",font:{size:10}}}}};
  function drawOverviewCharts(){
    const labels=[], rev=[], exp=[], orders=[];for(let i=6;i>=0;i--){const d=iso(-i);labels.push(new Date(`${d}T00:00:00`).toLocaleDateString("en-IN",{weekday:"short"}));rev.push(sum(state.sales.filter(s=>s.date===d&&s.status!=="Refunded"),s=>s.amount)+sum(state.transactions.filter(t=>t.date===d&&t.type==="income"),t=>t.amount));exp.push(sum(state.transactions.filter(t=>t.date===d&&t.type==="expense"),t=>t.amount));orders.push(state.sales.filter(s=>s.date===d&&s.status!=="Refunded").length);}
    makeChart("revenueExpenseChart",{type:"line",data:{labels,datasets:[{label:"Revenue",data:rev,borderColor:"#2563eb",backgroundColor:"#2563eb",tension:.35,pointRadius:3},{label:"Expenses",data:exp,borderColor:"#f59e0b",backgroundColor:"#f59e0b",tension:.35,pointRadius:3}]},options:{...chartDefaults,interaction:{mode:"index",intersect:false}}});
    makeChart("salesChart",{type:"bar",data:{labels,datasets:[{label:"Orders",data:orders,backgroundColor:"#60a5fa",borderRadius:5,maxBarThickness:28}]},options:{...chartDefaults,plugins:{...chartDefaults.plugins,legend:{display:false}}}});
    const cats={};state.sales.filter(s=>s.status!=="Refunded").forEach(s=>cats[s.category||"Other"]=(cats[s.category||"Other"]||0)+Number(s.amount));const categoryLabels=Object.keys(cats);
    makeChart("categoryChart",{type:"doughnut",data:{labels:categoryLabels.length?categoryLabels:["No data"],datasets:[{data:categoryLabels.length?Object.values(cats):[1],backgroundColor:["#2563eb","#60a5fa","#34d399","#fbbf24","#a78bfa"],borderWidth:0,hoverOffset:4}]},options:{responsive:true,maintainAspectRatio:false,cutout:"68%",plugins:{legend:{position:"bottom",labels:{usePointStyle:true,boxWidth:7,padding:15,font:{family:"Inter",size:10},color:"#64748b"}}}}});
    const total=state.leads.length||1, stages=[["All leads",state.leads.length],["Qualified",state.leads.filter(l=>l.status==="Qualified").length],["Contacted",state.leads.filter(l=>l.status==="Contacted").length],["Converted",state.leads.filter(l=>l.status==="Converted").length]];
    $("#funnelChart").innerHTML=stages.map(([name,n])=>`<div class="funnel-row"><span>${name}</span><div class="funnel-track"><div class="funnel-fill" style="width:${Math.max(n?5:0,n/total*100)}%"></div></div><strong>${n}</strong></div>`).join("");
  }
  function renderRecent(){
    const recent=[...state.sales].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);
    $("#recentSales").innerHTML=recent.length?`<div class="simple-list">${recent.map(s=>`<div class="simple-row"><div><strong>${escapeHtml(s.customer)}</strong><small>${escapeHtml(s.product)} · ${fmtDate(s.date)}</small></div><div style="text-align:right"><div class="amount">${money(s.amount)}</div>${badge(s.status)}</div></div>`).join("")}</div>`:empty();
    const tasks=[...state.tasks].filter(t=>t.status!=="Completed").sort((a,b)=>(a.priority==="High"?0:1)-(b.priority==="High"?0:1)).slice(0,4);
    $("#priorityTasks").innerHTML=tasks.length?`<div class="simple-list">${tasks.map(t=>`<div class="simple-row"><div><strong>${escapeHtml(t.title)}</strong><small>${escapeHtml(t.assignee)} · Due ${fmtDate(t.due)}</small></div>${badge(t.priority)}</div>`).join("")}</div>`:empty("All caught up!");
  }
  function renderSales(){
    const sales=state.sales.filter(s=>s.status!=="Refunded"), total=sum(sales,s=>s.amount);
    $("#salesKpis").innerHTML=[miniKpi("Total sales",money(total)),miniKpi("Orders",sales.length),miniKpi("Average order value",money(sales.length?total/sales.length:0)),miniKpi("Pending payment",state.sales.filter(s=>s.status==="Pending").length)].join("");
    const q=($("#salesSearch")?.value||"").toLowerCase(),status=$("#salesStatus")?.value||"";
    const rows=state.sales.filter(s=>(!status||s.status===status)&&[s.customer,s.product,s.status,s.category].join(" ").toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date)).map(s=>`<tr><td>${fmtDate(s.date)}</td><td class="table-primary">${escapeHtml(s.customer)}</td><td>${escapeHtml(s.product)}</td><td class="table-primary">${money(s.amount)}</td><td>${badge(s.status)}</td><td>${actions("sale",s.id)}</td></tr>`);
    $("#salesTable").innerHTML=table(["Date","Customer","Product / service","Amount","Status","Actions"],rows,"No sales match your filters.");
  }
  function renderFinance(){
    const income=allIncome(),expense=expenses(),profit=income-expense,margin=income?profit/income*100:0;
    $("#financeKpis").innerHTML=[miniKpi("Total income",money(income)),miniKpi("Total expenses",money(expense)),miniKpi("Net profit",money(profit)),miniKpi("Profit margin",`${margin.toFixed(1)}%`)].join("");
    $("#profitSnapshot").innerHTML=`<div class="profit-highlight ${profit<0?"negative":""}"><span>Net profit</span><strong>${money(profit)}</strong></div><div class="snapshot-line"><span>Total income</span><strong>${money(income)}</strong></div><div class="snapshot-line"><span>Total expenses</span><strong>${money(expense)}</strong></div><div class="snapshot-line"><span>Profit margin</span><strong>${income?margin.toFixed(1)+"%":"— (no income)"}</strong></div>`;
    const tx=[...state.transactions.map(t=>({...t,displayType:t.type})),...state.sales.filter(s=>s.status!=="Refunded").map(s=>({id:s.id,date:s.date,type:"income",displayType:"sale",category:s.category||"Sales",description:`Sale — ${s.customer}: ${s.product}`,amount:s.amount,linkedSale:true}))].sort((a,b)=>b.date.localeCompare(a.date));
    const type=$("#financeType")?.value||"";
    const rows=tx.filter(t=>!type||(type==="income"&&t.type==="income")||t.type===type).map(t=>`<tr><td>${fmtDate(t.date)}</td><td>${badge(t.type==="income"?"Income":"Expense")}</td><td>${escapeHtml(t.category||"—")}</td><td>${escapeHtml(t.description||"—")}${t.linkedSale?'<span class="table-sub">Linked sale · not duplicated in records</span>':""}</td><td class="table-primary">${t.type==="expense"?"−":"+"}${money(t.amount)}</td><td>${t.linkedSale?'<span class="muted">From sales</span>':actions("transaction",t.id)}</td></tr>`);
    $("#financeTable").innerHTML=table(["Date","Type","Category","Description","Amount","Actions"],rows,"No transactions yet.");
    const months=[];for(let i=5;i>=0;i--){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);months.push({key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`,label:d.toLocaleDateString("en-IN",{month:"short"})});}
    makeChart("cashflowChart",{type:"bar",data:{labels:months.map(m=>m.label),datasets:[{label:"Income",data:months.map(m=>sum(state.sales.filter(s=>s.date.startsWith(m.key)&&s.status!=="Refunded"),s=>s.amount)+sum(state.transactions.filter(t=>t.date.startsWith(m.key)&&t.type==="income"),t=>t.amount)),backgroundColor:"#60a5fa",borderRadius:4},{label:"Expenses",data:months.map(m=>sum(state.transactions.filter(t=>t.date.startsWith(m.key)&&t.type==="expense"),t=>t.amount)),backgroundColor:"#fbbf24",borderRadius:4}]},options:chartDefaults});
  }
  function renderMarketing(){
    const leads=state.leads,qualified=leads.filter(l=>l.status==="Qualified").length,converted=leads.filter(l=>l.status==="Converted").length;
    $("#marketingKpis").innerHTML=[miniKpi("Total leads",leads.length),miniKpi("Qualified leads",qualified),miniKpi("Converted leads",converted),miniKpi("Conversion rate",leads.length?`${(converted/leads.length*100).toFixed(1)}%`:"0%")].join("");
    const channels=["Website","Instagram","Facebook","Referral","Direct Outreach"],max=Math.max(1,...channels.map(c=>leads.filter(l=>l.source===c).length));
    $("#channelPerformance").innerHTML=channels.map(c=>{const n=leads.filter(l=>l.source===c).length;return `<div class="channel-item"><span>${c}</span><div class="channel-track"><span style="width:${n/max*100}%"></span></div><strong>${n}</strong></div>`;}).join("");
    const statuses=["New","Qualified","Contacted","Converted","Lost"];$("#leadStatusSummary").innerHTML=`<div class="status-summary">${statuses.map(s=>`<div class="status-tile"><strong>${leads.filter(l=>l.status===s).length}</strong><span>${s}</span></div>`).join("")}</div>`;
    const q=($("#leadSearch")?.value||"").toLowerCase(),status=$("#leadStatus")?.value||"";
    const rows=leads.filter(l=>(!status||l.status===status)&&[l.name,l.company,l.contact,l.source,l.status].join(" ").toLowerCase().includes(q)).map(l=>`<tr><td class="table-primary">${escapeHtml(l.name)}</td><td>${escapeHtml(l.company)}</td><td>${escapeHtml(l.contact)}</td><td>${escapeHtml(l.source)}</td><td>${badge(l.status)}</td><td>${actions("lead",l.id)}</td></tr>`);
    $("#leadsTable").innerHTML=table(["Name","Company","Contact","Source","Status","Actions"],rows,"No leads match your filters.");
  }
  function renderOperations(){
    const a=state.operations;$("#operationsKpis").innerHTML=[miniKpi("Total work items",a.length),miniKpi("Pending work",a.filter(x=>x.status==="Pending"||x.status==="In Progress").length),miniKpi("Completed",a.filter(x=>x.status==="Completed").length),miniKpi("Delayed",a.filter(x=>x.status==="Delayed").length)].join("");
    const status=$("#operationsStatus")?.value||"",rows=a.filter(x=>!status||x.status===status).map(x=>`<tr><td class="table-primary">${escapeHtml(x.title)}</td><td>${escapeHtml(x.owner)}</td><td>${fmtDate(x.due)}</td><td>${badge(x.priority)}</td><td>${badge(x.status)}</td><td>${actions("operation",x.id)}</td></tr>`);
    $("#operationsTable").innerHTML=table(["Task / job","Owner","Due date","Priority","Status","Actions"],rows,"No work items found.");
  }
  function renderManpower(){
    const e=state.employees;$("#manpowerKpis").innerHTML=[miniKpi("Total employees",e.length),miniKpi("Present today",e.filter(x=>x.attendance==="Present").length),miniKpi("On leave",e.filter(x=>x.attendance==="On Leave").length),miniKpi("Tasks assigned",sum(e,x=>x.assigned))].join("");
    const q=($("#employeeSearch")?.value||"").toLowerCase(),rows=e.filter(x=>[x.name,x.department,x.role,x.attendance].join(" ").toLowerCase().includes(q)).map(x=>`<tr><td class="table-primary">${escapeHtml(x.name)}</td><td>${escapeHtml(x.department)}</td><td>${escapeHtml(x.role)}</td><td>${badge(x.attendance==="On Leave"?"On Leave":x.attendance)}</td><td>${x.assigned}</td><td>${actions("employee",x.id)}</td></tr>`);
    $("#employeesTable").innerHTML=table(["Name","Department","Role","Attendance","Assigned tasks","Actions"],rows,"No employees found.");
  }
  function renderTasks(){
    const t=state.tasks;$("#tasksKpis").innerHTML=[miniKpi("Total tasks",t.length),miniKpi("Pending",t.filter(x=>x.status==="Pending").length),miniKpi("In progress",t.filter(x=>x.status==="In Progress").length),miniKpi("Completed",t.filter(x=>x.status==="Completed").length)].join("");
    const q=($("#taskSearch")?.value||"").toLowerCase(),status=$("#taskStatus")?.value||"",rows=t.filter(x=>(!status||x.status===status)&&[x.title,x.assignee,x.priority,x.status].join(" ").toLowerCase().includes(q)).map(x=>`<tr><td class="table-primary">${escapeHtml(x.title)}</td><td>${escapeHtml(x.assignee)}</td><td>${fmtDate(x.due)}</td><td>${badge(x.priority)}</td><td>${badge(x.status)}</td><td>${actions("task",x.id,x.status!=="Completed"?`<button class="action-btn" data-complete="${x.id}">✓ Done</button>`:"")}</td></tr>`);
    $("#tasksTable").innerHTML=table(["Task","Assigned to","Due date","Priority","Status","Actions"],rows,"No tasks match your filters.");
  }
  function renderSettings(){$("#businessName").value=settings.businessName||"My Business";$("#currency").value=settings.currency||"INR";}
  function renderAll(){renderOverview();renderSales();renderFinance();renderMarketing();renderOperations();renderManpower();renderTasks();renderSettings();persist();}
  function navigate(page){if(!$("#page-"+page))return;currentPage=page;$$(".page-section").forEach(s=>s.classList.toggle("active",s.id==="page-"+page));$$(".nav-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("#pageCrumb").textContent=page.charAt(0).toUpperCase()+page.slice(1);$("#sidebar").classList.remove("mobile-open");$("#mobileScrim").classList.remove("visible");if(page==="overview")renderOverview();if(page==="sales")renderSales();if(page==="finance")renderFinance();if(page==="marketing")renderMarketing();if(page==="operations")renderOperations();if(page==="manpower")renderManpower();if(page==="tasks")renderTasks();}
  const field=(name,label,type="text",opts={})=>`<label class="${opts.full?"full":""}">${label}${type==="select"?`<select name="${name}" ${opts.required===false?"":"required"}>${opts.options.map(o=>`<option value="${escapeHtml(o)}" ${String(o)===String(opts.value??"")?"selected":""}>${escapeHtml(o)}</option>`).join("")}</select>`:`<input name="${name}" type="${type}" ${opts.required===false?"":"required"} ${opts.min!==undefined?`min="${opts.min}"`:""} ${opts.step?`step="${opts.step}"`:""} placeholder="${opts.placeholder||""}" ${opts.value!==undefined?`value="${escapeHtml(opts.value)}"`:""}>`}</label>`;
  function formFields(type,item={}){
    const val=(k,d="")=>item[k]??d;
    const f={
      sale:field("date","Sale date","date",{value:val("date",iso()),full:true})+field("customer","Customer name","text",{value:val("customer")})+field("product","Product / service","text",{value:val("product")})+field("amount","Amount","number",{value:val("amount"),min:0,step:"0.01"})+field("category","Category","select",{value:val("category","Services"),options:["Services","Products","Consulting","Other"]})+field("status","Payment status","select",{value:val("status","Paid"),options:["Paid","Pending","Refunded"]}),
      income:field("date","Date","date",{value:val("date",iso())})+field("category","Category","select",{value:val("category","Other"),options:["Consulting","Services","Products","Other"]})+field("description","Description","text",{value:val("description"),full:true})+field("amount","Amount","number",{value:val("amount"),min:0,step:"0.01"}),
      expense:field("date","Date","date",{value:val("date",iso())})+field("category","Category","select",{value:val("category","Operations"),options:["Software","Operations","Marketing","Travel","Payroll","Other"]})+field("description","Description","text",{value:val("description"),full:true})+field("amount","Amount","number",{value:val("amount"),min:0,step:"0.01"}),
      lead:field("name","Lead name","text",{value:val("name")})+field("company","Company","text",{value:val("company")})+field("contact","Email or phone","text",{value:val("contact")})+field("source","Source","select",{value:val("source","Website"),options:["Website","Instagram","Facebook","Referral","Direct Outreach"]})+field("status","Lead status","select",{value:val("status","New"),options:["New","Qualified","Contacted","Converted","Lost"]})+field("date","Date added","date",{value:val("date",iso())}),
      task:field("title","Task title","text",{value:val("title"),full:true})+field("assignee","Assigned person","text",{value:val("assignee")})+field("due","Due date","date",{value:val("due",iso())})+field("priority","Priority","select",{value:val("priority","Medium"),options:["Low","Medium","High"]})+field("status","Status","select",{value:val("status","Pending"),options:["Pending","In Progress","Completed"]}),
      operation:field("title","Task / job","text",{value:val("title"),full:true})+field("owner","Owner","text",{value:val("owner")})+field("due","Due date","date",{value:val("due",iso())})+field("priority","Priority","select",{value:val("priority","Medium"),options:["Low","Medium","High"]})+field("status","Status","select",{value:val("status","Pending"),options:["Pending","In Progress","Completed","Delayed"]}),
      employee:field("name","Employee name","text",{value:val("name")})+field("department","Department","text",{value:val("department")})+field("role","Role / designation","text",{value:val("role")})+field("attendance","Attendance","select",{value:val("attendance","Present"),options:["Present","Absent","On Leave"]})+field("assigned","Assigned tasks","number",{value:val("assigned",0),min:0,step:"1"})
    };
    return f[type]||"";
  }
  function openModal(type="sale",item=null){
    editing=item?{type,id:item.id}:null;$("#entryType").value=type;$("#entryType").disabled=!!item;$("#modalTitle").textContent=item?"Edit "+typeLabel(type):"Add "+typeLabel(type);$("#dynamicFields").innerHTML=formFields(type,item||{});$("#formMessage").textContent="";$("#modalBackdrop").classList.add("open");$("#modalBackdrop").setAttribute("aria-hidden","false");setTimeout(()=>$("#dynamicFields input")?.focus(),40);
  }
  function typeLabel(type){return ({sale:"Sale",income:"Income",expense:"Expense",lead:"Lead",task:"Task",operation:"Work item",employee:"Employee",transaction:"Transaction"})[type]||type;}
  function closeModal(){$("#modalBackdrop").classList.remove("open");$("#modalBackdrop").setAttribute("aria-hidden","true");$("#entryType").disabled=false;editing=null;$("#entryForm").reset();}
  function formObject(form){const out={};new FormData(form).forEach((v,k)=>out[k]=v);return out;}
  function saveEntry(e){e.preventDefault();const type=$("#entryType").value,data=formObject($("#entryForm"));if(!data.date&&["sale","income","expense","lead"].includes(type)){ $("#formMessage").textContent="Please choose a valid date.";return;}
    const numeric=["sale","income","expense"].includes(type);if(numeric&&(!(Number(data.amount)>0)||!Number.isFinite(Number(data.amount)))){$("#formMessage").textContent="Amount must be greater than zero.";return;}
    const target=type==="income"||type==="expense"?"transactions":type==="sale"?"sales":type==="lead"?"leads":type==="task"?"tasks":type==="operation"?"operations":"employees";
    if(numeric)data.amount=Number(data.amount);if(type==="employee")data.assigned=Number(data.assigned)||0;
    if(editing){const arr=state[target];const idx=arr.findIndex(x=>x.id===editing.id);if(idx>=0)arr[idx]={...arr[idx],...data};}
    else state[target].unshift({id:uid(),...data});
    persist();closeModal();renderAll();toast(editing?"Record updated":"Entry saved successfully");}
  function deleteRecord(type,id){const map={sale:"sales",transaction:"transactions",lead:"leads",task:"tasks",operation:"operations",employee:"employees"};const key=map[type];if(!key)return;const item=state[key].find(x=>x.id===id);if(!item)return;if(!confirm(`Delete "${item.title||item.customer||item.name||item.description||"this record"}"? This cannot be undone.`))return;state[key]=state[key].filter(x=>x.id!==id);persist();renderAll();toast("Record deleted");}
  function editRecord(type,id){const map={sale:"sales",transaction:"transactions",lead:"leads",task:"tasks",operation:"operations",employee:"employees"};const item=state[map[type]]?.find(x=>x.id===id);if(!item)return;if(type==="transaction"){openModal(item.type,item);$("#entryType").value=item.type;return;}openModal(type,item);}
  function resetDemo(){if(!confirm("Reset all records and settings to the original demo data? Your current local changes will be lost."))return;state=demoData();settings={currency:"INR",businessName:"My Business"};persist();renderAll();navigate("overview");toast("Demo data restored");}
  function globalSearch(){const q=$("#globalSearch").value.trim().toLowerCase();if(!q)return;const match=state.leads.some(l=>[l.name,l.company,l.contact].join(" ").toLowerCase().includes(q))?"marketing":state.sales.some(s=>[s.customer,s.product].join(" ").toLowerCase().includes(q))?"sales":state.tasks.some(t=>t.title.toLowerCase().includes(q))?"tasks":null;if(match){navigate(match);if(match==="sales"){$("#salesSearch").value=q;renderSales();}if(match==="marketing"){$("#leadSearch").value=q;renderMarketing();}if(match==="tasks"){$("#taskSearch").value=q;renderTasks();}}else toast("No matching record found in sales, leads, or tasks.");}
  function bindEvents(){
    $("#mainNav").addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b)navigate(b.dataset.page);});
    document.addEventListener("click",e=>{const go=e.target.closest("[data-go]");if(go)navigate(go.dataset.go);const add=e.target.closest("[data-add-type]");if(add)openModal(add.dataset.addType);const edit=e.target.closest("[data-edit]");if(edit)editRecord(edit.dataset.edit,edit.dataset.id);const del=e.target.closest("[data-delete]");if(del)deleteRecord(del.dataset.delete,del.dataset.id);const done=e.target.closest("[data-complete]");if(done){const t=state.tasks.find(x=>x.id===done.dataset.complete);if(t){t.status="Completed";persist();renderAll();toast("Task marked completed");}}});
    $("#topAdd").addEventListener("click",()=>openModal("sale"));$("#overviewAdd").addEventListener("click",()=>openModal("sale"));
    $("#closeModal").addEventListener("click",closeModal);$("#cancelModal").addEventListener("click",closeModal);$("#modalBackdrop").addEventListener("click",e=>{if(e.target===$("#modalBackdrop"))closeModal();});
    $("#entryType").addEventListener("change",()=>{$("#dynamicFields").innerHTML=formFields($("#entryType").value);$("#formMessage").textContent="";});
    $("#entryForm").addEventListener("submit",saveEntry);
    $("#dateRange").addEventListener("change",renderOverview);
    $("#salesSearch").addEventListener("input",renderSales);$("#salesStatus").addEventListener("change",renderSales);
    $("#leadSearch").addEventListener("input",renderMarketing);$("#leadStatus").addEventListener("change",renderMarketing);
    $("#operationsStatus").addEventListener("change",renderOperations);$("#employeeSearch").addEventListener("input",renderManpower);$("#taskSearch").addEventListener("input",renderTasks);$("#taskStatus").addEventListener("change",renderTasks);$("#financeType").addEventListener("change",renderFinance);
    $("#settingsForm").addEventListener("submit",e=>{e.preventDefault();settings.businessName=$("#businessName").value.trim()||"My Business";settings.currency=$("#currency").value;persist();renderAll();toast("Settings saved");});
    $("#resetDemo").addEventListener("click",resetDemo);$("#settingsReset").addEventListener("click",resetDemo);
    $("#collapseSidebar").addEventListener("click",()=>document.body.classList.toggle("sidebar-collapsed"));
    $("#mobileMenu").addEventListener("click",()=>{$("#sidebar").classList.add("mobile-open");$("#mobileScrim").classList.add("visible");});$("#mobileScrim").addEventListener("click",()=>{$("#sidebar").classList.remove("mobile-open");$("#mobileScrim").classList.remove("visible");});
    $("#globalSearch").addEventListener("keydown",e=>{if(e.key==="Enter")globalSearch();});$("#globalSearch").addEventListener("input",e=>{if(!e.target.value.trim()){$("#salesSearch").value="";$("#leadSearch").value="";$("#taskSearch").value="";renderSales();renderMarketing();renderTasks();}});
    document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();});
  }
  function init(){const now=new Date();$("#todayDate").textContent=now.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"});bindEvents();renderAll();}
  init();
})();