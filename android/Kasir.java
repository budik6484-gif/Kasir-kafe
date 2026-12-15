package id.kopikita.kasirkafe;

import android.accounts.*;
import android.app.*;
import android.content.*;
import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.net.Uri;
import android.util.Base64;
import java.util.UUID;
import android.print.PrintManager;
import android.util.AtomicFile;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public final class Kasir extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private void finishPicker(Uri uri) {
        ValueCallback<Uri[]> pending = picker;
        picker = null;
        if (pending != null) pending.onReceiveValue(uri == null ? null : new Uri[]{uri});
    }
    @Override protected void onDestroy() {
        finishPicker(null);
        super.onDestroy();
    }
    private static final String HOME = "https://appassets.androidplatform.net/";
    private String csv;
    private volatile String profile = "local", email = "";

    private void applyRotation(String mode) {
        int requested = "portrait".equals(mode) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
            : "landscape".equals(mode) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            : ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR;
        setRequestedOrientation(requested);
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        applyRotation(getPreferences(MODE_PRIVATE).getString("rotation","auto"));
        web = new WebView(this);
        setContentView(web);
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> result, FileChooserParams params) {
                finishPicker(null);
                picker = result;
                Intent choose = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
                    .putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/jpeg","image/png","image/webp"});
                try { startActivityForResult(choose,3); }
                catch (ActivityNotFoundException e) {
                    finishPicker(null);
                    message("Pengelola foto tidak tersedia.");
                }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith(HOME)) {
                    String name = url.substring(HOME.length());
                    if (name.matches("photos/[a-f0-9-]{36}")) {
                        try {
                            return new WebResourceResponse("image/webp",null,
                                new FileInputStream(photoFile(name.substring(7))));
                        } catch (IOException ignored) {}
                    }
                    if (name.matches("[a-zA-Z0-9_/-]+[.](html|js|css|webp|woff2)")) {
                        String ext = name.substring(name.lastIndexOf('.')+1);
                        String mime = ext.equals("js") ? "application/javascript" :
                            ext.equals("woff2") ? "font/woff2" : ext.equals("webp") ? "image/webp" : "text/"+ext;
                        try {
                            return new WebResourceResponse(mime, "UTF-8", getAssets().open(name));
                        } catch (IOException ignored) {}
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        web.addJavascriptInterface(new Register(), "Kopi");
        web.loadUrl(HOME+"index.html");
    }
    private void message(String text) {
        runOnUiThread(() -> Toast.makeText(this,text,Toast.LENGTH_LONG).show());
    }
    private AtomicFile file() {
        return new AtomicFile(new File(getFilesDir(),profile+".json"));
    }
    private File photoFile(String id) {
        return new File(getFilesDir(),profile+"-"+id+".webp");
    }
    public final class Register {
        @JavascriptInterface public String storePhoto(String encoded) {
            if(encoded.length() > 3000000) return "";
            String id=UUID.randomUUID().toString();
            File target=photoFile(id);
            try (FileOutputStream out=new FileOutputStream(target)) {
                out.write(Base64.decode(encoded,Base64.DEFAULT));
                out.getFD().sync();
                return "/photos/"+id;
            } catch(IOException | IllegalArgumentException e) {
                target.delete();
                return "";
            }
        }
        @JavascriptInterface public void removePhoto(String path) {
            if(path.matches("/photos/[a-f0-9-]{36}")) photoFile(path.substring(8)).delete();
        }
        @JavascriptInterface public String rotation() {
            return getPreferences(MODE_PRIVATE).getString("rotation","auto");
        }
        @JavascriptInterface public void rotate(String mode) {
            if (!"auto".equals(mode) && !"portrait".equals(mode) && !"landscape".equals(mode)) return;
            runOnUiThread(() -> {
                getPreferences(MODE_PRIVATE).edit().putString("rotation",mode).apply();
                applyRotation(mode);
            });
        }
        @JavascriptInterface public String user() { return email; }
        @JavascriptInterface public String load() {
            AtomicFile storage = file();
            try {return new String(storage.readFully(),StandardCharsets.UTF_8);}
            catch (FileNotFoundException e) {return storage.getBaseFile().exists() ? "" : "null";}
            catch (IOException e) {return "";}
        }
        @JavascriptInterface public boolean save(String data) {
            AtomicFile storage = file();
            FileOutputStream out = null;
            try {
                out = storage.startWrite();
                out.write(data.getBytes(StandardCharsets.UTF_8));
                out.getFD().sync();
                storage.finishWrite(out);
                return true;
            } catch (IOException e) {
                if (out != null) storage.failWrite(out);
                return false;
            }
        }
        @JavascriptInterface public void printReceipt() {
            runOnUiThread(() -> {
                PrintManager pm = getSystemService(PrintManager.class);
                if (pm != null) pm.print("Struk KopiKita",web.createPrintDocumentAdapter("Struk"),null);
                else message("Layanan cetak tidak tersedia.");
            });
        }
        @JavascriptInterface public void exportCSV(String content) {
            runOnUiThread(() -> {
                csv = content;
                Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("text/csv").putExtra(Intent.EXTRA_TITLE,"penjualan.csv");
                try {startActivityForResult(create,1);} catch(ActivityNotFoundException e){message("Pengelola file tidak tersedia.");}
            });
        }
        @JavascriptInterface public void logout() {
            runOnUiThread(() -> {email=""; profile="local"; web.reload();});
        }
        @JavascriptInterface public void login() {
            runOnUiThread(() -> {
                Intent chooser = AccountManager.newChooseAccountIntent(null,null,new String[]{"com.google"},
                    "Pilih akun Google untuk kasir",null,null,null);
                try {startActivityForResult(chooser,2);} catch(ActivityNotFoundException e){message("Akun Google tidak tersedia di HP ini.");}
            });
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        if (code==3) {
            Uri uri = result==RESULT_OK && data!=null ? data.getData() : null;
            try {
                if (uri!=null && "content".equals(uri.getScheme()) &&
                    java.util.Arrays.asList("image/jpeg","image/png","image/webp").contains(getContentResolver().getType(uri))) {
                    finishPicker(uri);
                    return;
                }
            } catch(SecurityException ignored) {}
            finishPicker(null);
            if (uri!=null) message("Pilih foto JPG, PNG, atau WebP.");
            return;
        }
        if (result != RESULT_OK || data == null) return;
        if (code==1 && csv!=null && data.getData()!=null) {
            try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                out.write(csv.getBytes(StandardCharsets.UTF_8));
                message("Laporan disimpan.");
            } catch(Exception e){message("Laporan gagal disimpan.");}
            csv=null;
        }
        if (code==2) {
            String name = data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME);
            if (name==null || !"com.google".equals(data.getStringExtra(AccountManager.KEY_ACCOUNT_TYPE))) return;
            Account account = new Account(name,"com.google");
            AccountManager.get(this).getAuthToken(account,"oauth2:https://www.googleapis.com/auth/userinfo.email",
                null,this, future -> {
                    try {
                        String token = future.getResult().getString(AccountManager.KEY_AUTHTOKEN);
                        if (token==null) throw new IOException();
                        new Thread(() -> verify(name,token)).start();
                    } catch(Exception e){message("Akses Google belum disetujui. Periksa pengaturan OAuth.");}
                },null);
        }
    }
    private void verify(String name,String token) {
        try {
            HttpURLConnection conn=(HttpURLConnection)new URL("https://www.googleapis.com/oauth2/v2/userinfo").openConnection();
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(10000);
            conn.setInstanceFollowRedirects(false);
            conn.setRequestProperty("Authorization","Bearer "+token);
            StringBuilder body=new StringBuilder();
            try (BufferedReader reader=new BufferedReader(new InputStreamReader(conn.getInputStream(),StandardCharsets.UTF_8))) {
                String line;
                while((line=reader.readLine())!=null) body.append(line);
            } finally {conn.disconnect();}
            JSONObject user=new JSONObject(body.toString());
            String id=user.getString("id");
            if(!id.matches("[0-9]+") || !name.equalsIgnoreCase(user.getString("email")) || !user.getBoolean("verified_email")) throw new IOException();
            runOnUiThread(() -> {
                if(!isDestroyed()){profile="google-"+id;email=name;web.reload();}
            });
        } catch(Exception e){message("Google belum dapat memverifikasi akun. Periksa internet dan izin OAuth.");}
    }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? window.goBack() : false",result -> {
            if (!"true".equals(result)) moveTaskToBack(true);
        });
    }
}
