// Demo video players. The leading video starts by itself, with sound when the browser allows it.
(function () {
  var box = document.querySelector('[data-lead]'), lead, soundButton = box && box.querySelector('.sound'), quiet = false;
  var others = [], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function api(done) {
    if (window.YT && YT.Player) return done();
    var before = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (before) before(); done(); };
    if (document.querySelector('script[src*="iframe_api"]')) return;
    var script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(script);
  }
  function make(target, id, events, start) {
    return new YT.Player(target, { width: '100%', height: '100%', videoId: id, host: 'https://www.youtube-nocookie.com', playerVars: { autoplay: start ? 1 : 0, playsinline: 1, rel: 0 }, events: events });
  }
  function onScreen() { var r = box.getBoundingClientRect(); return r.bottom > 80 && r.top < innerHeight - 80; }
  function withSound() {
    if (!quiet || !lead) return;
    quiet = false;
    soundButton.hidden = true;
    lead.unMute(); lead.setVolume(80); lead.playVideo();
  }

  if (box) api(function () {
    lead = make('lead-player', box.dataset.lead, {
      onReady: function (event) {
        var player = event.target;
        if (calm) return;
        player.unMute(); player.setVolume(80); player.playVideo();
        // Most browsers refuse sound until the visitor has clicked something. Then it plays silently and offers sound.
        setTimeout(function () {
          var state = player.getPlayerState();
          if (state === 1 || state === 3 && !player.isMuted() && player.getCurrentTime() > 0) return;
          quiet = true; player.mute(); player.playVideo(); soundButton.hidden = false;
        }, 1500);
      },
      onStateChange: function (event) { if (event.data === 1) others.forEach(function (player) { if (player.pauseVideo) player.pauseVideo(); }); }
    }, !calm);
    soundButton.addEventListener('click', withSound);
    // The first click or key press anywhere turns sound on, while the video is still in view.
    ['pointerdown', 'keydown'].forEach(function (name) {
      document.addEventListener(name, function (event) {
        if (event.target.closest && event.target.closest('a, .play')) return;
        if (onScreen()) withSound();
      });
    });
    if (window.IntersectionObserver) new IntersectionObserver(function (seen) {
      if (!seen[0].isIntersecting && lead.pauseVideo) lead.pauseVideo();
    }).observe(box);
  });

  document.querySelectorAll('[data-video]').forEach(function (button) {
    button.addEventListener('click', function () {
      var holder = document.createElement('div'), inner = document.createElement('div');
      holder.className = 'player ' + (button.classList.contains('vertical') ? 'vertical' : '');
      holder.appendChild(inner); button.replaceWith(holder);
      if (lead && lead.pauseVideo) lead.pauseVideo();
      api(function () {
        others.push(make(inner, button.dataset.video, {
          onReady: function (event) { event.target.playVideo(); },
          onStateChange: function (event) {
            if (event.data !== 1) return;
            if (lead && lead.pauseVideo) lead.pauseVideo();
            others.forEach(function (player) { if (player !== event.target && player.pauseVideo) player.pauseVideo(); });
          }
        }, true));
      });
    });
  });
})();
