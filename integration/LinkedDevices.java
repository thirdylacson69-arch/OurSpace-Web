package com.thirdy.ourspace;

import android.app.Activity;
import android.widget.Toast;
import android.content.Intent;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.android.gms.tasks.Tasks;
import org.json.JSONObject;
import org.json.JSONArray;
import java.net.URL;
import java.net.HttpURLConnection;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;

/** Integration helper. Local QR capture and authenticated device approval. */
public final class LinkedDevices {
    private final Activity host;
    private final String endpoint;
    public LinkedDevices(Activity host, String endpoint) {
        if (!"https://ourspace-vm.thirdylacson69.workers.dev".equals(endpoint))
            throw new IllegalArgumentException("Trusted HTTPS pairing endpoint required");
        this.host = host;
        this.endpoint = endpoint;
    }
    private interface Work { void run() throws Exception; }
    private void background(final Work work) {
        new Thread(new Runnable(){ public void run(){
            try { work.run(); }
            catch(Exception e) {
                android.util.Log.e("AppError", "Linked device operation failed", e);
                host.runOnUiThread(new Runnable(){ public void run(){Toast.makeText(host,"Link unavailable. Try again.",Toast.LENGTH_SHORT).show();}});
            }
        }},"OurSpaceLinkedDevices").start();
    }
    private void ui(final Runnable work) { host.runOnUiThread(new Runnable(){ public void run(){ if(!host.isFinishing()&&!host.isDestroyed())work.run(); }}); }
    private JSONObject post(String path, JSONObject body, String owner) throws Exception {
        FirebaseUser user=FirebaseAuth.getInstance().getCurrentUser();
        if(user==null||!owner.equals(user.getUid()))throw new SecurityException();
        String token=Tasks.await(user.getIdToken(false),15,TimeUnit.SECONDS).getToken();
        HttpURLConnection c=(HttpURLConnection)new URL(endpoint+path).openConnection();
        try {
            c.setInstanceFollowRedirects(false);c.setConnectTimeout(10000);c.setReadTimeout(15000);
            c.setRequestMethod("POST");c.setDoOutput(true);
            c.setRequestProperty("Authorization","Bearer "+token);c.setRequestProperty("Content-Type","application/json");
            try(java.io.OutputStream out=c.getOutputStream()){out.write(body.toString().getBytes(StandardCharsets.UTF_8));}
            if(c.getResponseCode()!=200)throw new java.io.IOException("Pairing request rejected");
            try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] b=new byte[4096];int n;
                while((n=in.read(b))!=-1){out.write(b,0,n);if(out.size()>131072)throw new java.io.IOException("Response too large");}
                return new JSONObject(out.toString("UTF-8"));
            }
        }finally{c.disconnect();}
    }
    public void onScanned(String raw) {
        if(raw==null||!raw.matches("ourspace-link:v2:[a-f0-9]{32}:[a-f0-9]{64}:[0-9]{13}:[0-9]{6}")){
            Toast.makeText(host,"Invalid OurSpace code",Toast.LENGTH_SHORT).show();return;
        }
        final String[] fields=raw.split(":");
        final long expires=Long.parseLong(fields[4]);
        if(expires<=System.currentTimeMillis()||expires>System.currentTimeMillis()+120000L){
            Toast.makeText(host,"Code expired. Scan the latest QR.",Toast.LENGTH_SHORT).show();return;
        }
        FirebaseUser user=FirebaseAuth.getInstance().getCurrentUser();
        if(user==null)return;
        if(fields[2].equals("00000000000000000000000000000000")){Toast.makeText(host,"Scanner test only. No device linked.",1).show();return;}
        final String owner=user.getUid(),code=fields[5];
        ui(new Runnable(){ public void run(){
            Sheet page=new Sheet("Confirm this browser","Only approve your own browser if these digits match. It will have access to your account.");
            android.widget.TextView digits=text(code.substring(0,3)+"  "+code.substring(3),32,green,true);
            digits.setTypeface(android.graphics.Typeface.MONOSPACE);digits.setBackground(round(0xffeaf1e7,18));digits.setMinHeight(dp(76));
            page.put(digits,16);
            page.action("Approve",green,new Runnable(){public void run(){
                    background(new Work(){ public void run() throws Exception {
                post("/pair/approve",new JSONObject().put("id",fields[2]).put("hash",fields[3]).put("expires",expires).put("code",code),owner);
                ui(new Runnable(){ public void run(){
                Toast.makeText(host,"Device approved",Toast.LENGTH_SHORT).show();}});
                }});
            }});
            page.action("Cancel",0xfff4e8e9,null);page.show();
        }});
    }
    private int dp(float n){return Math.round(n*host.getResources().getDisplayMetrics().density);}
    private final int ink=0xff303b35, green=0xff395f50, rose=0xff944a63, subtle=0xff626962;
    private android.graphics.drawable.GradientDrawable round(int color,int radius){
        android.graphics.drawable.GradientDrawable d=new android.graphics.drawable.GradientDrawable();
        d.setColor(color);d.setCornerRadius(dp(radius));return d;
    }
    private android.widget.TextView text(String label,int size,int color,boolean bold){
        android.widget.TextView t=new android.widget.TextView(host);
        t.setText(label);t.setTextSize(size);t.setTextColor(color);
        t.setTypeface(android.graphics.Typeface.create("sans-serif",bold?1:0));
        t.setGravity(17);t.setLineSpacing(dp(2),1);return t;
    }
    private final class Sheet {
        final android.app.Dialog window=new android.app.Dialog(host);
        final android.widget.LinearLayout column=new android.widget.LinearLayout(host);
        Sheet(String title,String detail){
            window.requestWindowFeature(1);
            android.widget.ScrollView scroll=new android.widget.ScrollView(host);
            scroll.setBackground(round(0xfffffaf7,28));scroll.setClipToOutline(true);
            column.setOrientation(1);column.setPadding(dp(20),dp(12),dp(20),dp(18));
            scroll.addView(column);window.setContentView(scroll);
            android.widget.TextView tag=text("O U R S P A C E   /   W E B",11,rose,true);
            put(tag,6);put(text(title,24,ink,true),8);put(text(detail,14,subtle,false),6);
        }
        void put(android.view.View v,int gap){
            android.widget.LinearLayout.LayoutParams lp=new android.widget.LinearLayout.LayoutParams(-1,-2);
            lp.topMargin=dp(gap);column.addView(v,lp);
        }
        void action(String label,int color,final Runnable task){
            android.widget.TextView t=text(label,16,color==green||color==rose?0xffffffff:green,true);
            t.setMinHeight(dp(49));t.setPadding(dp(10),dp(9),dp(10),dp(9));t.setBackground(round(color,17));
            t.setFocusable(true);t.setOnClickListener(new android.view.View.OnClickListener(){
                public void onClick(android.view.View v){window.dismiss();if(task!=null)task.run();}
            });put(t,10);
        }
        void show(){
            if(host.isFinishing()||host.isDestroyed())return;
            android.view.Window w=window.getWindow();
            w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(0));
            w.setSoftInputMode(16);w.setDimAmount(.52f);
            window.show();
            android.util.DisplayMetrics m=host.getResources().getDisplayMetrics();
            w.setLayout(Math.min(dp(410),m.widthPixels-dp(28)),-2);
        }
    }
    private final class Finder extends android.view.View {
        final android.graphics.Paint paint=new android.graphics.Paint(1);
        Finder(){super(host);}
        protected void onDraw(android.graphics.Canvas c){
            super.onDraw(c);
            float w=getWidth(),h=getHeight(),a=Math.min(w,h)*.38f,x=w/2,y=h/2;
            paint.setStyle(android.graphics.Paint.Style.FILL);paint.setColor(0x700b1d18);
            c.drawRect(0,0,w,y-a,paint);c.drawRect(0,y+a,w,h,paint);
            c.drawRect(0,y-a,x-a,y+a,paint);c.drawRect(x+a,y-a,w,y+a,paint);
            paint.setStyle(android.graphics.Paint.Style.STROKE);paint.setStrokeCap(android.graphics.Paint.Cap.ROUND);
            paint.setColor(0xffe2ffdf);paint.setStrokeWidth(dp(4));
            c.save();
            for(int i=0;i<4;i++){
                android.graphics.Path path=new android.graphics.Path();
                path.moveTo(x-a,y-a+dp(31));path.lineTo(x-a,y-a+dp(13));
                path.quadTo(x-a,y-a,x-a+dp(13),y-a);path.lineTo(x-a+dp(31),y-a);
                c.drawPath(path,paint);c.rotate(90,x,y);
            }
            c.restore();
            float line=y+(a-dp(12))*(float)Math.sin(android.os.SystemClock.uptimeMillis()*.0025);
            paint.setStrokeWidth(dp(2));paint.setColor(0xddffbfcf);
            c.drawLine(x-a+dp(9),line,x+a-dp(9),line,paint);
            if(isShown())postInvalidateDelayed(33);
        }
    }
    public void scan() {
        if(android.os.Build.VERSION.SDK_INT>=23 && host.checkSelfPermission(android.Manifest.permission.CAMERA)!=0){
            host.requestPermissions(new String[]{android.Manifest.permission.CAMERA}, 43182);
            Toast.makeText(host,"After allowing camera, tap Link a device again.",Toast.LENGTH_LONG).show();
            return;
        }
        new Reader().start();
    }
    private final class Reader implements android.view.TextureView.SurfaceTextureListener {
        final android.view.TextureView preview=new android.view.TextureView(host);
        final android.webkit.WebView engine=new android.webkit.WebView(host);
        android.app.Dialog dialog;
        android.hardware.Camera camera;
        boolean closed, ready;
        void start(){
            final Sheet page=new Sheet("Scan QR code","Center the QR from OurSpace Web inside the frame.");
            dialog=page.window;
            android.widget.FrameLayout lens=new android.widget.FrameLayout(host);
            lens.setBackground(round(0xff17241f,22));lens.setClipToOutline(true);
            lens.addView(preview,-1,-1);lens.addView(new Finder(),-1,-1);
            page.put(lens,16);
            android.util.DisplayMetrics metrics=host.getResources().getDisplayMetrics();
            lens.getLayoutParams().height=Math.min(dp(340),Math.min(metrics.widthPixels-dp(68),(int)(metrics.heightPixels*.48)));
            page.put(text("Only scan a browser you trust.",13,subtle,false),12);
            page.action("Paste code",green,new Runnable(){public void run(){stop();enterCode();}});
            page.action("Cancel",0xfff4e8e9,null);
            dialog.setOnDismissListener(new android.content.DialogInterface.OnDismissListener(){public void onDismiss(android.content.DialogInterface ignored){stop();}});
            preview.setSurfaceTextureListener(this);
            engine.getSettings().setAllowFileAccess(false);
            engine.getSettings().setAllowContentAccess(false);
            engine.getSettings().setBlockNetworkLoads(true);
            engine.getSettings().setJavaScriptEnabled(true);
            engine.setWebViewClient(new android.webkit.WebViewClient(){
                public void onPageFinished(android.webkit.WebView v,String url){
                    if(!closed)v.evaluateJavascript("typeof jsQR==='function'",new android.webkit.ValueCallback<String>(){ public void onReceiveValue(String result){
                        if(!"true".equals(result)){fail();return;}
                        ready=true; next();
                    }});
                }
            });
            page.show();
            preview.getViewTreeObserver().addOnWindowFocusChangeListener(new android.view.ViewTreeObserver.OnWindowFocusChangeListener(){public void onWindowFocusChanged(boolean focused){if(!focused&&!closed){dialog.dismiss();stop();}}});
            engine.loadData(android.util.Base64.encodeToString(("<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none';script-src 'unsafe-inline'\"><script>"+decoder()+"</script>").getBytes(StandardCharsets.UTF_8),2),"text/html","base64");
        }
        void stop(){
            if(closed)return;
            closed=true;
            if(camera!=null){try{camera.stopPreview();}finally{camera.release();camera=null;}}
            engine.destroy();
        }
        void fail(){
            if(closed)return;
            dialog.dismiss();stop();enterCode();
            Toast.makeText(host,"Scanner unavailable. Use Paste code.",Toast.LENGTH_LONG).show();
        }
        public void onSurfaceTextureAvailable(android.graphics.SurfaceTexture surface,int width,int height){
            try{
                camera=android.hardware.Camera.open();
                android.hardware.Camera.Parameters p=camera.getParameters();
                android.hardware.Camera.Size best=null;
                for(android.hardware.Camera.Size s:p.getSupportedPreviewSizes())
                    if(best==null||Math.abs(s.width-800)<Math.abs(best.width-800))best=s;
                p.setPreviewSize(best.width,best.height);
                p.setPreviewFormat(17);
                if(p.getSupportedFocusModes().contains("continuous-picture"))p.setFocusMode("continuous-picture");
                camera.setParameters(p);
                android.hardware.Camera.CameraInfo sensor=new android.hardware.Camera.CameraInfo();
                android.hardware.Camera.getCameraInfo(0,sensor);
                int angle=(sensor.orientation+360-90*host.getWindowManager().getDefaultDisplay().getRotation())%360;
                camera.setDisplayOrientation(angle);
                float ratio=angle%180==0?(float)best.width/best.height:(float)best.height/best.width;
                float scale=ratio*height/width;
                android.graphics.Matrix crop=new android.graphics.Matrix();
                crop.setScale(Math.max(1f,scale),Math.max(1f,1f/scale),width*.5f,height*.5f);
                preview.setTransform(crop);
                camera.setPreviewTexture(surface);camera.startPreview();next();
            }catch(Exception ex){fail();}
        }
        void next(){
            if(closed||!ready||camera==null)return;
            if(!preview.hasWindowFocus()){preview.postDelayed(new Runnable(){ public void run(){next();}},250);return;}
            camera.setOneShotPreviewCallback(new android.hardware.Camera.PreviewCallback(){public void onPreviewFrame(byte[] bytes,android.hardware.Camera cam){
                if(closed||cam!=camera)return;
                if(bytes==null){fail();return;}
                android.hardware.Camera.Size size=cam.getParameters().getPreviewSize();
                String y=android.util.Base64.encodeToString(bytes,0,size.width*size.height,2);
                String js="(function(){var a=atob('"+y+"'),b=new Uint8ClampedArray(a.length*4);for(var i=0;i<a.length;i++){b[4*i]=b[4*i+1]=b[4*i+2]=a.charCodeAt(i);b[4*i+3]=255}var q=jsQR(b,"+size.width+","+size.height+",{inversionAttempts:'dontInvert'});return q?q.data:''})()";
                engine.evaluateJavascript(js,new android.webkit.ValueCallback<String>(){ public void onReceiveValue(String result){
                    if(closed)return;
                    if(result!=null&&result.matches("\"ourspace-link:v2:[a-f0-9]{32}:[a-f0-9]{64}:[0-9]{13}:[0-9]{6}\"")){
                        dialog.dismiss();stop();onScanned(result.substring(1,result.length()-1));
                    }else preview.postDelayed(new Runnable(){ public void run(){next();}},160);
                }});
            }});
        }
        public boolean onSurfaceTextureDestroyed(android.graphics.SurfaceTexture s){stop();dialog.dismiss();return true;}
        public void onSurfaceTextureSizeChanged(android.graphics.SurfaceTexture s,int w,int h){}
        public void onSurfaceTextureUpdated(android.graphics.SurfaceTexture s){}
    }
    private static String decoder(){
        throw new IllegalStateException("Bundle jsQR at build time");
    }
    public void enterCode() {
        final Sheet page=new Sheet("Paste link code","Paste the full OurSpace link from the QR code. The six digits are for confirmation only.");
        final android.widget.EditText input=new android.widget.EditText(host);
        page.window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
        input.setHint("ourspace-link:v2:…");input.setTextColor(ink);input.setHintTextColor(subtle);
        input.setTextSize(15);input.setSingleLine(true);input.setInputType(0x80091);
        input.setPadding(dp(14),dp(15),dp(14),dp(15));
        android.graphics.drawable.GradientDrawable field=round(0xfff2f5ee,16);
        field.setStroke(dp(1),0xffacbfad);input.setBackground(field);page.put(input,18);
        final android.widget.TextView hint=text("",13,rose,false);page.put(hint,4);
        page.action("Continue",green,new Runnable(){public void run(){onScanned(input.getText().toString().trim());}});
        final android.view.View go=page.column.getChildAt(page.column.getChildCount()-1);
        go.setEnabled(false);go.setAlpha(.45f);
        input.addTextChangedListener(new android.text.TextWatcher(){
            public void beforeTextChanged(CharSequence s,int a,int b,int c){}
            public void onTextChanged(CharSequence s,int a,int b,int c){}
            public void afterTextChanged(android.text.Editable value){
                String raw=value.toString().trim();
                boolean valid=raw.matches("ourspace-link:v2:[a-f0-9]{32}:[a-f0-9]{64}:[0-9]{13}:[0-9]{6}");
                go.setEnabled(valid);go.setAlpha(valid?1f:.45f);
                hint.setText(valid||raw.length()==0?"":"Paste the entire link code.");
            }
        });
        android.widget.TextView paste=text("Paste from clipboard",15,green,true);
        paste.setMinHeight(dp(48));paste.setFocusable(true);paste.setBackground(round(0xfff4ebea,17));
        paste.setOnClickListener(new android.view.View.OnClickListener(){
            public void onClick(android.view.View v){
                android.content.ClipboardManager cb=(android.content.ClipboardManager)host.getSystemService("clipboard");
                android.content.ClipData clip=cb==null?null:cb.getPrimaryClip();
                CharSequence value=clip==null||clip.getItemCount()==0?null:clip.getItemAt(0).getText();
                if(value==null||!value.toString().trim().startsWith("ourspace-link:v2:")){
                    hint.setText("Copy the full OurSpace link first.");return;
                }
                input.setText(value.toString().trim());
            }
        });
        page.put(paste,8);
        page.action("Scan instead",0xffe7eee5,new Runnable(){public void run(){scan();}});
        page.action("Cancel",0,null);page.show();
    }
    public void showDevices() {
        FirebaseUser user=FirebaseAuth.getInstance().getCurrentUser();if(user==null)return;
        final String owner=user.getUid();
        final Sheet page=new Sheet("Linked devices","Connect your browser or manage access to your account.");
        page.action("Link a device",green,new Runnable(){public void run(){scan();}});
        page.action("Paste code",0xffe7eee5,new Runnable(){public void run(){enterCode();}});
        final android.widget.TextView status=text("Checking browsers…",14,subtle,false);
        page.put(status,20);page.show();
        background(new Work(){public void run() throws Exception {
            try{
                JSONArray list=post("/pair/devices",new JSONObject(),owner).getJSONArray("devices");
                final String[] labels=new String[list.length()],ids=new String[list.length()];
                for(int i=0;i<list.length();i++){
                    JSONObject row=list.getJSONObject(i);ids[i]=row.getString("id");
                    labels[i]=row.getString("label")+"\n"+java.text.DateFormat.getDateTimeInstance(2,3).format(new java.util.Date(row.getLong("createdAt")));
                }
                ui(new Runnable(){public void run(){
                    if(!page.window.isShowing())return;
                    status.setText(labels.length==0?"No linked browsers yet.":"Choose a browser to log it out.");
                    for(int i=0;i<labels.length;i++){
                        final int index=i;
                        page.action(labels[i],0xfff4ebea,new Runnable(){public void run(){
                            Sheet ask=new Sheet("Log out this device?",labels[index]);
                            ask.action("Log out",rose,new Runnable(){public void run(){
                                background(new Work(){public void run() throws Exception {
                                    post("/pair/revoke",new JSONObject().put("id",ids[index]),owner);
                                    ui(new Runnable(){public void run(){showDevices();}});
                                }});
                            }});
                            ask.action("Cancel",0xffe7eee5,new Runnable(){public void run(){showDevices();}});
                            ask.show();
                        }});
                    }
                    page.action("Done",0,null);
                }});
            }catch(Exception problem){
                ui(new Runnable(){public void run(){
                    if(!page.window.isShowing())return;
                    status.setText("Couldn’t load linked browsers.");
                    page.action("Try again",0xfff4ebea,new Runnable(){public void run(){showDevices();}});
                    page.action("Close",0,null);
                }});
            }
        }});
    }
}
