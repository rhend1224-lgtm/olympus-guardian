package com.olympus.guardian;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.JavascriptInterface;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
 private WebView web;
 private TextToSpeech tts;
 private volatile boolean ready=false;
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  web=new WebView(this);
  web.setBackgroundColor(0xff142641);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(true);
  web.getSettings().setAllowContentAccess(false);
  web.getSettings().setAllowFileAccessFromFileURLs(false);
  web.getSettings().setAllowUniversalAccessFromFileURLs(false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){
    return !request.getUrl().toString().startsWith("file:///android_asset/");
   }
  });
  web.addJavascriptInterface(new Bridge(),"OlympusVoice");
  setContentView(web);
  tts=new TextToSpeech(this,status->{
   if(status==TextToSpeech.SUCCESS && tts!=null){
    int result=tts.setLanguage(Locale.KOREA);
    ready=result!=TextToSpeech.LANG_MISSING_DATA && result!=TextToSpeech.LANG_NOT_SUPPORTED;
    if(ready){applyVoice(getPreferences(MODE_PRIVATE).getString("narrator_voice",""));tts.setSpeechRate(.84f);tts.setPitch(.96f);}

   }
  });
  web.loadUrl("file:///android_asset/index.html");hideBars();
 }
 private void hideBars(){
  if(Build.VERSION.SDK_INT>=30){
   WindowInsetsController c=getWindow().getInsetsController();
   if(c!=null){c.hide(WindowInsets.Type.systemBars());c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);}
  }
  getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
 }
 @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)hideBars();}
 private boolean koreanOffline(Voice v){
  return v.getLocale().getLanguage().equals("ko") && !v.isNetworkConnectionRequired() &&
    (v.getFeatures()==null || !v.getFeatures().contains("notInstalled"));
 }
 private boolean femaleNamed(Voice v){
  return v.getName().toLowerCase(Locale.ROOT).matches(".*(female|woman|여성|여자|선희|서연|유나|seoyeon|sounhi|sunhi|yuna|heami|haemi|sora).*");
 }
 private void applyVoice(String name){
  if(tts==null || tts.getVoices()==null)return;
  Voice best=null; int score=-1;
  for(Voice v:tts.getVoices()){
   if(!koreanOffline(v))continue;
   if(v.getName().equals(name)){best=v;break;}
   int points=v.getQuality()+(femaleNamed(v)?1000:0);
   if(points>score){score=points;best=v;}
  }
  if(best!=null)tts.setVoice(best);
 }
 private class Bridge{
  @JavascriptInterface public void speak(String text,String style){runOnUiThread(()->{if(ready&&tts!=null){
   tts.setSpeechRate("question".equals(style)?.94f:"battle".equals(style)?.90f:.84f);
   tts.setPitch("question".equals(style)?1f:.96f);
   tts.speak(text,TextToSpeech.QUEUE_FLUSH,null,"olympus");
  }});}
  @JavascriptInterface public String voices(){
   JSONArray arr=new JSONArray();
   try{if(ready&&tts!=null&&tts.getVoices()!=null){for(Voice v:tts.getVoices()){if(koreanOffline(v)){JSONObject j=new JSONObject();j.put("id",v.getName());j.put("name",v.getName()+(femaleNamed(v)?" · 여성 음색":""));arr.put(j);}}}}catch(Exception ignored){}
   return arr.toString();
  }
  @JavascriptInterface public String selectedVoice(){return getPreferences(MODE_PRIVATE).getString("narrator_voice","");}
  @JavascriptInterface public void selectVoice(String name){getPreferences(MODE_PRIVATE).edit().putString("narrator_voice",name).apply();runOnUiThread(()->applyVoice(name));}
  @JavascriptInterface public void stop(){runOnUiThread(()->{if(tts!=null)tts.stop();});}
  @JavascriptInterface public void fullscreen(){runOnUiThread(()->hideBars());}
 }
 @Override protected void onPause(){super.onPause();if(tts!=null)tts.stop();if(web!=null)web.onPause();}
 @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();hideBars();}
 @Override public void onBackPressed(){if(web!=null)web.evaluateJavascript("backAction()",null);else super.onBackPressed();}
 @Override protected void onDestroy(){if(tts!=null){tts.stop();tts.shutdown();}if(web!=null){web.removeJavascriptInterface("OlympusVoice");web.destroy();}super.onDestroy();}
}
