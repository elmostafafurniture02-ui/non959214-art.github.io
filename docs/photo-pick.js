/* اختيار صورة للبحث: شيت صغير فيه اختيارين — الكاميرا أو الاستوديو.
   الصورة بتتصغّر هنا (٤٢٠ بكسل) وبتتحفظ في sessionStorage، وبعدها بنروح على
   /photo-search/ اللي بيحسب البصمة ويجيب أقرب الموديلات.
   الملف ده مستخدم في الرئيسية (React) وفي صفحة «بحث بالكود» وفي صفحة البحث نفسها،
   فالشكل والسلوك واحد في كل مكان. */
(function () {
  if (window.StorePhotoPick) return;

  var KEY = 'storePhotoPick';
  var MAX = 420;
  var built = null;

  var CSS = ''
    + '.spk-bg{position:fixed;inset:0;background:rgba(0,0,0,.62);z-index:9000;display:flex;align-items:flex-end;justify-content:center;padding:0;animation:spk-fade .16s ease-out}'
    + '.spk-box{box-sizing:border-box;width:100%;max-width:520px;background:#17181c;border:1px solid rgba(255,255,255,.10);border-bottom:0;border-radius:22px 22px 0 0;padding:16px 14px calc(20px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:9px;font-family:Cairo,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#ececee;animation:spk-up .2s ease-out}'
    + '.spk-t{font-size:16px;font-weight:700;text-align:center;margin:0 0 4px}'
    + '.spk-b{box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:0 16px;border-radius:16px;border:1px solid rgba(255,255,255,.10);background:#202127;color:#ececee;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer}'
    + '.spk-b.gold{background:linear-gradient(180deg,#e8d3a4,#cdae72);color:#211a0c;border-color:transparent}'
    + '.spk-b:active{transform:scale(.99)}'
    + '.spk-ic{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px}'
    + '.spk-x{border:0;background:transparent;color:rgba(236,236,238,.62);font-family:inherit;font-size:14px;padding:10px;cursor:pointer}'
    + '.spk-msg{position:fixed;inset-inline:0;bottom:calc(24px + env(safe-area-inset-bottom));display:flex;justify-content:center;z-index:9100;pointer-events:none;opacity:0;transition:opacity .2s}'
    + '.spk-msg.on{opacity:1}'
    + '.spk-msg span{background:#f5d34a;color:#241c05;font-weight:700;font-size:14px;border-radius:12px;padding:10px 18px;font-family:Cairo,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4)}'
    + '@keyframes spk-up{from{transform:translateY(14px);opacity:.6}to{transform:none;opacity:1}}'
    + '@keyframes spk-fade{from{opacity:0}to{opacity:1}}';

  var CAM_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.2a2 2 0 0 0 1.7-.95l.5-.8A1.6 1.6 0 0 1 10.2 3.5h3.6a1.6 1.6 0 0 1 1.3.75l.5.8A2 2 0 0 0 17.3 6h1.2A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/><circle cx="12" cy="12.4" r="3.6"/></svg>';
  var GAL_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.6"/><circle cx="8.4" cy="9.6" r="1.6"/><path d="M3.4 16.6l4.7-4.2a1.6 1.6 0 0 1 2.1 0l3 2.7"/><path d="M12.6 15.4l2.6-2.3a1.6 1.6 0 0 1 2.1 0l3.3 2.9"/></svg>';

  function toast(msg) {
    var el = document.createElement('div');
    el.className = 'spk-msg on';
    el.innerHTML = '<span></span>';
    el.firstChild.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.remove('on'); }, 2600);
    setTimeout(function () { el.remove(); }, 3000);
  }

  function build() {
    if (built) return built;
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var bg = document.createElement('div');
    bg.className = 'spk-bg';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-label', 'بحث بالصورة');
    bg.innerHTML = ''
      + '<div class="spk-box">'
      + '  <p class="spk-t">هتدوّر بصورة من فين؟</p>'
      + '  <label class="spk-b gold"><span class="spk-ic">' + CAM_SVG + '</span><span>افتحي الكاميرا وصوّري</span>'
      + '    <input type="file" accept="image/*" capture="environment" hidden /></label>'
      + '  <label class="spk-b"><span class="spk-ic">' + GAL_SVG + '</span><span>اختاري صورة من الاستوديو</span>'
      + '    <input type="file" accept="image/*" hidden /></label>'
      + '  <button type="button" class="spk-x">إلغاء</button>'
      + '</div>';

    var inputs = bg.querySelectorAll('input[type=file]');
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (f) handle(f);
        e.target.value = '';
      });
    }
    bg.querySelector('.spk-x').addEventListener('click', close);
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });

    document.body.appendChild(bg);
    built = { bg: bg };
    return built;
  }

  function close() {
    if (built) built.bg.style.display = 'none';
  }

  function handle(file) {
    close();
    if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || '')) {
      toast('الملف ده مش صورة');
      return;
    }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      try {
        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        var s = Math.min(1, MAX / Math.max(w, h));
        var cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
        var cv = document.createElement('canvas');
        cv.width = cw; cv.height = ch;
        var ctx = cv.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        var data = cv.toDataURL('image/jpeg', 0.82);
        try { sessionStorage.setItem(KEY, JSON.stringify({ t: data, at: Date.now() })); }
        catch (e) { window.__storePhotoPick = { t: data, at: Date.now() }; }
        URL.revokeObjectURL(url);
        location.assign('/photo-search/');
      } catch (e) {
        toast('مش قادرين نقرا الصورة دي، جرّبي صورة تانية');
      }
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      toast('مش قادرين نقرا الصورة دي، جرّبي صورة تانية');
    };
    img.src = url;
  }

  window.StorePhotoPick = {
    open: function () {
      var b = build();
      b.bg.style.display = '';
      return false;
    },
    close: close
  };
})();
