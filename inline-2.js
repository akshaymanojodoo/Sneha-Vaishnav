(function () {
  if (window.__pauseMediaOnHidden) return;
  window.__pauseMediaOnHidden = true;

  var known = new Set();      // every media element that has been asked to play
  var resume = new Set();     // the ones we paused on hide (and play again on return)
  var proto = window.HTMLMediaElement && HTMLMediaElement.prototype;
  if (!proto || !proto.play) return;

  var origPlay = proto.play;
  proto.play = function () {
    known.add(this);
    // a theme trying to (re)start music while the page is hidden: hold it until the guest is back
    if (document.hidden && !this.muted) { resume.add(this); return Promise.resolve(); }
    return origPlay.apply(this, arguments);
  };

  function sounding(m) { return m && !m.paused && !m.muted; }

  function onHide() {
    document.querySelectorAll('audio, video').forEach(function (m) { known.add(m); });
    known.forEach(function (m) {
      if (sounding(m)) { resume.add(m); try { m.pause(); } catch (e) {} }
    });
  }
  function onShow() {
    if (document.hidden) return;
    resume.forEach(function (m) {
      var p = origPlay.call(m);
      if (p && p.catch) p.catch(function () {});
    });
    resume.clear();
  }

  document.addEventListener('visibilitychange', function () { document.hidden ? onHide() : onShow(); });
  window.addEventListener('pagehide', onHide);    // iOS Safari when switching away
  window.addEventListener('pageshow', onShow);
})();
