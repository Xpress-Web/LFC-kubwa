export default function SectionTitle({eyebrow,title,text,link,href="#"}){
 return <div className="section-head">
  <div>

    <div className="eyebrow">{eyebrow}
    </div>

    <h2 className="section-title">{title}
    </h2>

    </div>
    
  {link ? <a className="btn btn-outline" href={href}>{link}</a> : text ?
   <p className="section-copy">{text}
   </p> : null}
 </div>
}
