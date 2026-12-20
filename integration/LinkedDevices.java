package com.thirdy.ourspace;

import android.app.Activity;
import android.app.AlertDialog;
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
            Toast.makeText(host,"Code expired. Generate another.",Toast.LENGTH_SHORT).show();return;
        }
        FirebaseUser user=FirebaseAuth.getInstance().getCurrentUser();
        if(user==null)return;
        if(fields[2].equals("00000000000000000000000000000000")){Toast.makeText(host,"Scanner test only. No device linked.",1).show();return;}
        final String owner=user.getUid(),code=fields[5];
        ui(new Runnable(){ public void run(){
                new AlertDialog.Builder(host).setTitle("Link OurSpace Web")
            .setMessage("Confirm the code on your browser: "+code+". Approving grants this browser access to your account. Only approve your own device.")
            .setNegativeButton("Cancel",null).setPositiveButton("Approve",new android.content.DialogInterface.OnClickListener(){ public void onClick(android.content.DialogInterface d, final int w){
                    background(new Work(){ public void run() throws Exception {
                post("/pair/approve",new JSONObject().put("id",fields[2]).put("hash",fields[3]).put("expires",expires).put("code",code),owner);
                ui(new Runnable(){ public void run(){
                Toast.makeText(host,"Device approved",Toast.LENGTH_SHORT).show();}});
                }});
            }}).show();
        }});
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
        AlertDialog dialog;
        android.hardware.Camera camera;
        boolean closed, ready;
        void start(){
            dialog=new AlertDialog.Builder(host).setTitle("Scan OurSpace Web QR")
                .setView(preview).setNegativeButton("Cancel",null)
                .setNeutralButton("Paste code",new android.content.DialogInterface.OnClickListener(){ public void onClick(android.content.DialogInterface d, final int w){enterCode();}}).create();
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
            dialog.show();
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
            dialog.dismiss();stop();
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
                camera.setDisplayOrientation((450-90*host.getWindowManager().getDefaultDisplay().getRotation())%360);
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
        final android.widget.EditText input=new android.widget.EditText(host);
        input.setHint("Paste OurSpace link code");
        input.setSingleLine(true);
        new AlertDialog.Builder(host).setTitle("Link a device")
            .setMessage("Scan the QR using a trusted device camera or copy the link code from the OurSpace browser, then paste the code here.")
            .setView(input).setNegativeButton("Cancel",null)
            .setPositiveButton("Continue",new android.content.DialogInterface.OnClickListener(){ public void onClick(android.content.DialogInterface d, final int w){onScanned(input.getText().toString().trim());}}).show();
    }
    public void showDevices() {
        FirebaseUser user=FirebaseAuth.getInstance().getCurrentUser();if(user==null)return;
        final String owner=user.getUid();
        background(new Work(){ public void run() throws Exception {
            JSONArray list=post("/pair/devices",new JSONObject(),owner).getJSONArray("devices");
            final String[] labels=new String[list.length()],ids=new String[list.length()];
            for(int i=0;i<list.length();i++){JSONObject row=list.getJSONObject(i);ids[i]=row.getString("id");labels[i]=row.getString("label")+" · "+new java.util.Date(row.getLong("createdAt"));}
            ui(new Runnable(){ public void run(){
                new AlertDialog.Builder(host).setTitle("Linked devices")
                .setItems(labels,new android.content.DialogInterface.OnClickListener(){ public void onClick(android.content.DialogInterface d, final int w){
                    new AlertDialog.Builder(host).setTitle("Log out this device?")
                    .setNegativeButton("Cancel",null).setPositiveButton("Log out",new android.content.DialogInterface.OnClickListener(){ public void onClick(android.content.DialogInterface d, int which){
                    background(new Work(){ public void run() throws Exception {
                        post("/pair/revoke",new JSONObject().put("id",ids[w]),owner);
                        ui(new Runnable(){ public void run(){LinkedDevices.this.showDevices();}});
                    }});
                }}).show();
            }}).setPositiveButton("Close",null).show();
            }});
        }});
    }
}
