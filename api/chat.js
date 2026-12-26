export default async function handler(req,res){
 if(req.method!=='POST') return res.status(405).json({error:'POST only'});
 const {message}=req.body||{};
 if(!process.env.GEMINI_API_KEY) return res.status(500).json({error:'GEMINI_API_KEY not set in Vercel'});
 const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:message||'Hello'}]}]})});
 const d=await r.json();
 res.json({reply:d.candidates?.[0]?.content?.parts?.[0]?.text||'No reply'});
}
