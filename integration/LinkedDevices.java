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

/** Integration helper. Host activity supplies QR scanner result and a deployed HTTPS pairing endpoint. */
public final class LinkedDevices {
    private final Activity host;
    private final String endpoint;
    public LinkedDevices(Activity host, String endpoint) {
        if (!endpoint.startsWith("https://") || endpoint.endsWith("/"))
            throw new IllegalArgumentException("Trusted HTTPS pairing endpoint required");
        this.host = host;
        this.endpoint = endpoint;
    }
    private interface Work { void run() throws Exception; }
    private void background(Work work) {
        new Thread(() -> {
            try { work.run(); }
            catch(Exception e) {
                android.util.Log.e("AppError", "Linked device operation failed", e);
                host.runOnUiThread(() -> Toast.makeText(host,"Link unavailable. Try again.",Toast.LENGTH_SHORT).show());
            }
        },"OurSpaceLinkedDevices").start();
    }
    private void ui(Runnable work) { host.runOnUiThread(() -> { if(!host.isFinishing()&&!host.isDestroyed())work.run(); }); }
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
        String[] fields=raw.split(":");
        long expires=Long.parseLong(fields[4]);
        if(expires<=System.currentTimeMillis()||expires>System.currentTimeMillis()+120000L){
            Toast.makeText(host,"Code expired. Generate another.",Toast.LENGTH_SHORT).show();return;
        }
        FirebaseUser user=FirebaseAuth.getInstance().getCurrentUser();
        if(user==null)return;
        final String owner=user.getUid(),code=fields[5];
        ui(()->new AlertDialog.Builder(host).setTitle("Link OurSpace Web")
            .setMessage("Confirm the code on your browser: "+code+". Approving grants this browser access to your account. Only approve your own device.")
            .setNegativeButton("Cancel",null).setPositiveButton("Approve",(d,w)->background(()->{
                post("/pair/approve",new JSONObject().put("id",fields[2]).put("hash",fields[3]).put("expires",expires).put("code",code),owner);
                ui(()->Toast.makeText(host,"Device approved",Toast.LENGTH_SHORT).show());
            })).show());
    }
    public void enterCode() {
        android.widget.EditText input=new android.widget.EditText(host);
        input.setHint("Paste OurSpace link code");
        input.setSingleLine(true);
        new AlertDialog.Builder(host).setTitle("Link a device")
            .setMessage("Scan the QR using a trusted device camera or copy the link code from the OurSpace browser, then paste the code here.")
            .setView(input).setNegativeButton("Cancel",null)
            .setPositiveButton("Continue",(d,w)->onScanned(input.getText().toString().trim())).show();
    }
    public void showDevices() {
        FirebaseUser user=FirebaseAuth.getInstance().getCurrentUser();if(user==null)return;
        final String owner=user.getUid();
        background(()->{
            JSONArray list=post("/pair/devices",new JSONObject(),owner).getJSONArray("devices");
            String[] labels=new String[list.length()],ids=new String[list.length()];
            for(int i=0;i<list.length();i++){JSONObject row=list.getJSONObject(i);ids[i]=row.getString("id");labels[i]=row.getString("label")+" · "+new java.util.Date(row.getLong("createdAt"));}
            ui(()->new AlertDialog.Builder(host).setTitle("Linked devices")
                .setItems(labels,(d,w)->new AlertDialog.Builder(host).setTitle("Log out this device?")
                    .setNegativeButton("Cancel",null).setPositiveButton("Log out",(dialog,which)->background(()->{
                        post("/pair/revoke",new JSONObject().put("id",ids[w]),owner);
                        ui(this::showDevices);
                    })).show()).setPositiveButton("Close",null).show());
        });
    }
}
