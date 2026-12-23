import React from 'react';

const repeat = (count, render) => Array.from({ length: count }, (_, i) => render(i));
function Bone({ shape = 'line' }) {
  return <span aria-hidden="true" className={'skeleton-bone skeleton-' + (shape === 'heading' ? 'title' : shape)}/>;
}
function Rows({ count = 4 }) {
  return <div className="skeleton-rows">{repeat(count, i => <div className="skeleton-row" key={i}>
    <Bone shape="icon"/><div className="skeleton-row-copy"><Bone/><Bone shape="short"/></div><Bone shape="amount"/>
  </div>)}</div>;
}
function Cards() {
  return <div className="skeleton-cards">{repeat(3, i => <div className="skeleton-card" key={i}>
    <Bone shape="icon"/><div className="skeleton-row-copy"><Bone shape="short"/><Bone shape="value"/></div>
  </div>)}</div>;
}
function Calendar() {
  return <div className="skeleton-card skeleton-stack"><Bone shape="value"/><div className="skeleton-calendar">
    {repeat(35, i => <div key={i}><Bone shape="tiny"/><Bone shape="tiny"/></div>)}
  </div></div>;
}
export function PageSkeleton({ page = 'Overview' }) {
  return <div className="skeleton-page" role="status" aria-label="Loading workspace" aria-busy="true">
    <div className="skeleton-heading"><Bone shape="heading"/><Bone shape="subtitle"/></div>
    {page === 'Reports' ? <><Cards/><Calendar/></> :
      page === 'Overview' ? <>
        <div className="skeleton-hero"><div className="skeleton-row-copy"><Bone shape="short"/><Bone shape="hero-value"/><Bone shape="subtitle"/></div>
          <div className="skeleton-chart">{repeat(12, i => <span className="skeleton-bone" key={i}/>)}</div></div>
        <Cards/><div className="skeleton-columns"><div className="skeleton-card skeleton-stack"><Bone shape="value"/><Rows/></div>
          <div className="skeleton-card"><Bone shape="value"/><Bone shape="circle"/></div></div>
      </> : <><Cards/><div className="skeleton-card skeleton-stack"><Bone shape="value"/><Rows count={5}/></div></>}
  </div>;
}
export function SkeletonShell({ page }) {
  return <div className="skeleton-shell">
    <aside className="skeleton-sidebar" aria-hidden="true"><div className="skeleton-brand"><Bone shape="icon"/><Bone shape="value"/></div>
      {repeat(5, i => <div className="skeleton-nav" key={i}><Bone shape="icon"/><Bone/></div>)}
    </aside>
    <main className="skeleton-main"><PageSkeleton page={page}/></main>
  </div>;
}
