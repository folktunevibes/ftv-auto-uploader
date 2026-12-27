require('dotenv').config();
const express=require('express'), multer=require('multer'), {google}=require('googleapis');
const fs=require('fs'), path=require('path'), os=require('os'), {execFile}=require('child_process'), {promisify}=require('util');
const execFileAsync=promisify(execFile);
const app=express(), upload=multer({dest:path.join(os.tmpdir(),'ftv-uploads')});
const PORT=process.env.PORT||3000, TZ='Asia/Kolkata';
const jobs=[];
const oauth=new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID,process.env.GOOGLE_CLIENT_SECRET,process.env.GOOGLE_REDIRECT_URI||`http://localhost:${PORT}/auth/google/callback`);
let tokens=null;
app.use(express.static(path.join(__dirname,'public')));
app.get('/auth/google',(req,res)=>{const url=oauth.generateAuthUrl({access_type:'offline',prompt:'consent',scope:['https://www.googleapis.com/auth/youtube.upload']});res.redirect(url)});
app.get('/auth/google/callback',async(req,res)=>{try{const {tokens:t}=await oauth.getToken(req.query.code);tokens=t;oauth.setCredentials(tokens);res.redirect('/?connected=1')}catch(e){res.status(500).send('Google authorization failed: '+e.message)}});
function yt(){if(!tokens)throw new Error('Connect your YouTube channel first.');oauth.setCredentials(tokens);return google.youtube({version:'v3',auth:oauth})}
app.get('/api/status',(req,res)=>res.json({connected:!!tokens}));
app.get('/api/jobs',(req,res)=>res.json(jobs.slice().reverse().map(({title,publishAt,status})=>({title,publishAt,status}))));
function toUtc(date,time){ // interpret date/time as Asia/Kolkata (UTC+05:30)
 const [y,m,d]=date.split('-').map(Number),[hh,mm]=time.split(':').map(Number);
 return new Date(Date.UTC(y,m-1,d,hh-5,mm-30,0));
}
app.post('/api/upload',upload.fields([{name:'audio',maxCount:1},{name:'thumbnail',maxCount:1}]),async(req,res)=>{
 let audio=req.files?.audio?.[0],thumb=req.files?.thumbnail?.[0],videoPath;
 try{
  if(!audio||!thumb)throw new Error('Choose both an audio file and a thumbnail.');
  const {title,description='',startDate,startTime,gapMinutes='1'}=req.body;
  if(!title||!startDate||!startTime)throw new Error('Title, date and time are required.');
  const base=toUtc(startDate,startTime), gap=Number(gapMinutes);
  const last=jobs.length?new Date(jobs[jobs.length-1].publishAt):null;
  const publishAt=last&&last>=base?new Date(last.getTime()+gap*60000):base;
  if(publishAt.getTime()<Date.now()+15*60000)throw new Error('YouTube scheduling requires a future time. Choose a time at least 15 minutes from now.');
  const safe=path.join(os.tmpdir(),`ftv-${Date.now()}.mp4`);videoPath=safe;
  await execFileAsync(process.env.FFMPEG_PATH||'ffmpeg',['-y','-loop','1','-i',thumb.path,'-i',audio.path,'-c:v','libx264','-tune','stillimage','-c:a','aac','-b:a','192k','-pix_fmt','yuv420p','-shortest','-movflags','+faststart',safe]);
  const youtube=yt();
  const response=await youtube.videos.insert({part:['snippet','status'],requestBody:{snippet:{title:title.slice(0,100),description,categoryId:'10'},status:{privacyStatus:'private',publishAt:publishAt.toISOString(),selfDeclaredMadeForKids:false}},media:{body:fs.createReadStream(safe)}});
  const videoId=response.data.id;
  await youtube.thumbnails.set({videoId,media:{mimeType:thumb.mimetype,body:fs.createReadStream(thumb.path)}});
  jobs.push({title,publishAt:publishAt.toISOString(),status:'Scheduled',videoId});
  res.json({ok:true,message:`Uploaded privately and scheduled for ${publishAt.toLocaleString('en-IN',{timeZone:TZ})} IST. It will become public at that time.`,videoId});
 }catch(e){res.status(400).json({error:e.message})}
 finally{for(const f of [audio?.path,thumb?.path,videoPath])if(f)fs.promises.unlink(f).catch(()=>{})}
});
app.listen(PORT,()=>console.log(`FOLK TUNE VIBES uploader running at http://localhost:${PORT}`));
