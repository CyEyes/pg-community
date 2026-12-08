import React, { useState } from 'react';
import { Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '../../contexts/LanguageContext';

// Multi-platform integration samples (from the cookie-service SDK guide).
// String.raw keeps Swift's \(...) interpolation and other backslashes literal.
const IOS = String.raw`import Foundation

struct PrivaguardCookieClient {
    let domainKey: String            // "<UUID>"
    let baseUrl: URL                 // e.g. https://<your-gateway>
    var visitorId: String? = UserDefaults.standard.string(forKey: "pg_vid")

    var configUrl: URL { baseUrl.appendingPathComponent("api/v1/cookies/public/\(domainKey)/config") }
    var consentUrl: URL { baseUrl.appendingPathComponent("api/v1/cookies/public/\(domainKey)/consent/mobile") }

    func fetchConfig(completion: @escaping (Result<[String:Any], Error>) -> Void) {
        URLSession.shared.dataTask(with: configUrl) { data, _, err in
            if let err = err { return completion(.failure(err)) }
            guard let data = data,
                  let json = try? JSONSerialization.jsonObject(with: data) as? [String:Any]
            else { return completion(.failure(NSError(domain: "pg", code: 1))) }
            completion(.success(json))
        }.resume()
    }

    mutating func submit(choices: [String:Bool], action: String = "custom",
                         locale: String = "vi", completion: @escaping (Result<[String:Any], Error>) -> Void) {
        var req = URLRequest(url: consentUrl)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let body: [String:Any] = [
            "visitor_id": visitorId as Any,
            "choices": choices,
            "action": action,
            "locale": locale,
            "platform": "ios",
            "app_version": Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "unknown"
        ]
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)
        URLSession.shared.dataTask(with: req) { data, _, err in
            if let err = err { return completion(.failure(err)) }
            guard let data = data,
                  let json = try? JSONSerialization.jsonObject(with: data) as? [String:Any],
                  let vid = json["visitor_id"] as? String
            else { return completion(.failure(NSError(domain: "pg", code: 2))) }
            UserDefaults.standard.set(vid, forKey: "pg_vid")
            completion(.success(json))
        }.resume()
    }
}`;

const ANDROID = String.raw`import okhttp3.*
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import android.content.Context

class PrivaguardCookieClient(private val context: Context, val domainKey: String, val baseUrl: String) {
    private val prefs = context.getSharedPreferences("privaguard", Context.MODE_PRIVATE)
    private val client = OkHttpClient()
    private val json = "application/json".toMediaType()

    fun fetchConfig(): String? {
        val req = Request.Builder()
            .url("$baseUrl/api/v1/cookies/public/$domainKey/config")
            .get().build()
        return client.newCall(req).execute().use { it.body?.string() }
    }

    fun submit(choices: Map<String, Boolean>, action: String = "custom",
               locale: String = "vi"): String? {
        val payload = JSONObject().apply {
            put("visitor_id", prefs.getString("pg_vid", null))
            put("choices", JSONObject(choices))
            put("action", action)
            put("locale", locale)
            put("platform", "android")
            put("app_version", context.packageManager
                .getPackageInfo(context.packageName, 0).versionName)
        }.toString()
        val req = Request.Builder()
            .url("$baseUrl/api/v1/cookies/public/$domainKey/consent/mobile")
            .post(payload.toRequestBody(json)).build()
        client.newCall(req).execute().use { resp ->
            val body = resp.body?.string()
            JSONObject(body ?: "{}").optString("visitor_id").takeIf { it.isNotEmpty() }
                ?.let { prefs.edit().putString("pg_vid", it).apply() }
            return body
        }
    }
}`;

const RN = String.raw`import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const BASE = "https://<your-gateway>";
const KEY = "<UUID>";

export async function pgFetchConfig() {
  const r = await fetch(BASE + "/api/v1/cookies/public/" + KEY + "/config");
  return r.json();
}

export async function pgSubmit(choices, action = "custom", locale = "vi") {
  const visitorId = (await AsyncStorage.getItem("pg_vid")) || undefined;
  const r = await fetch(BASE + "/api/v1/cookies/public/" + KEY + "/consent/mobile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      visitor_id: visitorId,
      choices, action, locale,
      platform: Platform.OS,            // 'ios' | 'android'
      app_version: "1.0.0"
    })
  });
  const body = await r.json();
  if (body.visitor_id) await AsyncStorage.setItem("pg_vid", body.visitor_id);
  return body;
}`;

const FLUTTER = String.raw`import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:convert';
import 'dart:io' show Platform;

class PrivaguardCookie {
  final String domainKey;   // "<UUID>"
  final String baseUrl;     // https://<your-gateway>
  PrivaguardCookie(this.domainKey, this.baseUrl);

  Future<Map<String, dynamic>> fetchConfig() async {
    final r = await http.get(Uri.parse('$baseUrl/api/v1/cookies/public/$domainKey/config'));
    return jsonDecode(r.body);
  }

  Future<Map<String, dynamic>> submit(Map<String, bool> choices,
      {String action = 'custom', String locale = 'vi'}) async {
    final prefs = await SharedPreferences.getInstance();
    final body = jsonEncode({
      'visitor_id': prefs.getString('pg_vid'),
      'choices': choices,
      'action': action,
      'locale': locale,
      'platform': Platform.isIOS ? 'ios' : 'android',
    });
    final r = await http.post(
      Uri.parse('$baseUrl/api/v1/cookies/public/$domainKey/consent/mobile'),
      headers: {'Content-Type': 'application/json'},
      body: body,
    );
    final m = jsonDecode(r.body);
    if (m['visitor_id'] != null) await prefs.setString('pg_vid', m['visitor_id']);
    return m;
  }
}`;

const CMS = String.raw`/* WordPress — functions.php of the active theme (no plugin needed) */
add_action('wp_head', function () {
  echo '<script async src="https://<your-gateway>/sdk/privaguard-cookie.js" '
     . 'data-pg-domain-key="<UUID>" '
     . 'data-pg-api="https://<your-gateway>"></script>';
});

<!-- Shopify — theme.liquid, just before </head> -->
<script async src="https://<your-gateway>/sdk/privaguard-cookie.js"
  data-pg-domain-key="{{ settings.privaguard_domain_key }}"
  data-pg-api="https://<your-gateway>"></script>

<!-- Joomla / Drupal: paste the same <script> into a custom-HTML module. -->`;

const WEBHOOK = String.raw`// PrivaGuard signs each delivery with HMAC-SHA256.
// Incoming request headers:
//   X-PrivaGuard-Event: consent.recorded
//   X-PrivaGuard-Signature: sha256=<hex>
//   X-PrivaGuard-Delivery: <uuid>
// Body: { domain_id, record_id, visitor_id, action, choices, platform,
//         country_code, proof_hash }

const crypto = require("crypto");
function verify(secret, body, headerSig) {
  const mac = "sha256=" + crypto.createHmac("sha256", secret)
    .update(body).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(headerSig));
}
// Events: consent.recorded | consent.withdrawn | banner.published | test`;

type P = 'rest' | 'ios' | 'android' | 'rn' | 'flutter' | 'cms' | 'webhook';

const PlatformGuide: React.FC<{ domainKey: string }> = ({ domainKey }) => {
  const { t } = useLanguage();
  const [p, setP] = useState<P>('rest');
  const key = domainKey || '<UUID>';
  const sub = (code: string) => code.replace(/<UUID>/g, key);
  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${t('cookie.guide.copied')} ${label}`);
  };

  const CODE: Record<Exclude<P, 'rest'>, { label: string; code: string; note?: string }> = {
    ios: { label: 'iOS · Swift', code: sub(IOS), note: t('cookie.guide.note.att') },
    android: { label: 'Android · Kotlin', code: sub(ANDROID), note: t('cookie.guide.note.ump') },
    rn: { label: 'React Native', code: sub(RN) },
    flutter: { label: 'Flutter · Dart', code: sub(FLUTTER) },
    cms: { label: 'WordPress / Shopify', code: sub(CMS) },
    webhook: { label: 'Webhook (S2S)', code: sub(WEBHOOK), note: t('cookie.guide.note.webhook') },
  };

  const tabs: { k: P; label: string }[] = [
    { k: 'rest', label: 'REST API' },
    ...(Object.keys(CODE) as Exclude<P, 'rest'>[]).map((k) => ({ k, label: CODE[k].label })),
  ];

  const rest: { ep: string; verb: string; purpose: string }[] = [
    { ep: '/config', verb: 'GET', purpose: t('cookie.guide.rest.config') },
    { ep: '/consent  ·  /consent/mobile', verb: 'POST', purpose: t('cookie.guide.rest.consent') },
    { ep: '/withdraw', verb: 'POST', purpose: t('cookie.guide.rest.withdraw') },
    { ep: '/state?visitor_id=', verb: 'GET', purpose: t('cookie.guide.rest.state') },
    { ep: '/amp-consent', verb: 'GET', purpose: t('cookie.guide.rest.amp') },
  ];

  const active = p !== 'rest' ? CODE[p] : null;

  return (
    <div className="bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-lg p-4 text-xs">
      <h3 className="font-medium text-sm mb-1">{t('cookie.guide.title')}</h3>
      <p className="text-slate-600 dark:text-gray-300 mb-3">{t('cookie.guide.intro')}</p>

      {/* Platform tabs */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {tabs.map((tb) => (
          <button
            key={tb.k}
            onClick={() => setP(tb.k)}
            className={
              'px-2.5 py-1 rounded-md text-xs font-medium border transition ' +
              (p === tb.k
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white dark:bg-gray-900 text-slate-600 dark:text-gray-300 border-slate-200 dark:border-gray-700 hover:border-blue-400')
            }
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* REST reference */}
      {p === 'rest' && (
        <div className="space-y-3">
          <p className="text-slate-600 dark:text-gray-300">
            {t('cookie.guide.rest.base')}{' '}
            <code className="bg-white dark:bg-gray-900 border rounded px-1">
              https://&lt;gateway&gt;/api/v1/cookies/public/{key}
            </code>
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-slate-500 dark:text-gray-400 border-b border-slate-200 dark:border-gray-700">
                  <th className="py-1.5 pr-3 font-medium">{t('cookie.guide.rest.col.ep')}</th>
                  <th className="py-1.5 pr-3 font-medium">{t('cookie.guide.rest.col.verb')}</th>
                  <th className="py-1.5 font-medium">{t('cookie.guide.rest.col.purpose')}</th>
                </tr>
              </thead>
              <tbody>
                {rest.map((r) => (
                  <tr key={r.ep} className="border-b border-slate-100 dark:border-gray-800">
                    <td className="py-1.5 pr-3 font-mono">{r.ep}</td>
                    <td className="py-1.5 pr-3">
                      <span className="font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-gray-700">{r.verb}</span>
                    </td>
                    <td className="py-1.5">{r.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-slate-500 dark:text-gray-400">{t('cookie.guide.subst')}</p>
        </div>
      )}

      {/* Platform code sample */}
      {active && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-medium">{active.label}</span>
            <button
              onClick={() => copy(active.code, active.label)}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              <Copy className="w-3 h-3" /> {t('cookie.guide.copy')}
            </button>
          </div>
          <div className="bg-slate-900 text-slate-50 rounded-lg p-3 font-mono text-xs overflow-auto whitespace-pre max-h-96">
            {active.code}
          </div>
          {active.note && (
            <p className="mt-2 text-amber-700 dark:text-amber-400">⚠ {active.note}</p>
          )}
          <p className="mt-2 text-slate-500 dark:text-gray-400">{t('cookie.guide.subst')}</p>
        </div>
      )}
    </div>
  );
};

export default PlatformGuide;
