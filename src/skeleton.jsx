import React from 'react';

const repeat = (count, render) => Array.from({ length: count }, (_, i) => render(i));

function Bone({ shape = 'line' }) {
  return <span aria-hidden="true" className={'skeleton-bone skeleton-' + shape}/>;
}

function ListPanel({ count = 4 }) {
  return <div className="skeleton-card"><Bone shape="value"/>
    {repeat(count, i => <div className="skeleton-row" key={i}>
      <Bone shape="icon"/><div className="skeleton-copy"><Bone/><Bone shape="short"/></div><Bone shape="amount"/>
    </div>)}
  </div>;
}

function Summary({ count = 3 }) {
  return <div className="skeleton-cards">{repeat(count, i =>
    <div className="skeleton-card" key={i}><Bone shape="icon"/><Bone shape="value"/></div>
  )}</div>;
}

function Balance() {
  return <div className="skeleton-card skeleton-balance"><Bone/><Bone shape="total"/><Bone shape="short"/><Bone shape="track"/></div>;
}

function Overview() {
  return <div className="skeleton-dashboard">
    <Balance/>
    <div className="skeleton-card skeleton-today"><Bone shape="value"/><Bone shape="value"/></div>
    <Summary/>
    <div className="skeleton-card skeleton-trend"><Bone/><Bone shape="value"/><Bone shape="plot"/></div>
    <ListPanel count={5}/>
    <div className="skeleton-card skeleton-share"><Bone shape="value"/><Bone shape="circle"/><Bone shape="track"/></div>
  </div>;
}

function Reports() {
  return <div className="skeleton-reports">
    <Balance/>
    <div className="skeleton-card skeleton-month"><Bone shape="value"/>
      <div className="skeleton-calendar">{repeat(35, i => <span key={i}/>)}</div>
    </div>
    <ListPanel/>
  </div>;
}

function Content({ page }) {
  switch (page) {
    case 'Overview': return <Overview/>;
    case 'Reports': return <Reports/>;
    case 'Transactions': return <div className="skeleton-pair skeleton-expenses"><ListPanel count={7}/><ListPanel count={5}/></div>;
    case 'Fixed bills': return <><Summary count={2}/><ListPanel count={3}/><ListPanel count={2}/></>;
    case 'Budget': return <><Balance/><div className="skeleton-pair"><ListPanel count={2}/><ListPanel count={3}/></div></>;
    case 'Settings': return <><div className="skeleton-pair"><ListPanel/><ListPanel/></div><ListPanel count={2}/></>;
    default: return <ListPanel count={3}/>;
  }
}

export function PageSkeleton({ page = 'Overview' }) {
  return <div className="skeleton-page" role="status" aria-label={'Loading ' + page} aria-busy="true">
    <div className="skeleton-heading"><Bone shape="title"/><Bone shape={page === 'Overview' ? 'account' : 'action'}/></div>
    <Content page={page}/>
  </div>;
}

export function SkeletonShell({ page }) {
  return <div className="skeleton-shell">
    <aside className="skeleton-sidebar" aria-hidden="true">
      <div className="skeleton-brand"><img className="skeleton-brand-mark" src={import.meta.env.BASE_URL + 'mark.svg'} alt=""/><Bone shape="value"/></div>
      {repeat(6, i => <div className="skeleton-nav" key={i}><Bone shape="icon"/><Bone/></div>)}
      <div className="skeleton-footer"><Bone shape="icon"/><Bone/></div>
    </aside>
    <main className="skeleton-main"><PageSkeleton page={page}/></main>
    <div className="skeleton-dock" aria-hidden="true">{repeat(5, i => <Bone shape="icon" key={i}/>)}</div>
  </div>;
}
