var D = [
  {
    n: "Paris",
    c: "France",
    la: 48.86,
    lo: 2.35,
    L: [
      ["Eiffel Tower", "The iron icon of the skyline"],
      ["Louvre Museum", "Home of the Mona Lisa"],
      ["Notre-Dame", "Gothic cathedral on the Île de la Cité"],
    ],
    F: [
      ["Café de Flore", "Classic Saint-Germain café"],
      ["Bouillon Chartier", "Historic, affordable French dining"],
    ],
    O: ["Stroll along the Seine", "Sunset at Montmartre"],
  },
  {
    n: "Tokyo",
    c: "Japan",
    la: 35.68,
    lo: 139.69,
    L: [
      ["Senso-ji", "Tokyo's oldest temple, in Asakusa"],
      ["Shibuya Crossing", "The famous busy scramble crossing"],
      ["Tokyo Skytree", "Tall tower with city views"],
    ],
    F: [
      ["Ichiran Ramen", "Solo-booth tonkotsu ramen"],
      ["Tsukiji Outer Market", "Street food and fresh seafood"],
    ],
    O: ["Meiji Shrine walk", "Akihabara arcades"],
  },
  {
    n: "New York",
    c: "USA",
    la: 40.71,
    lo: -74.01,
    L: [
      ["Statue of Liberty", "Ferry from Battery Park"],
      ["Central Park", "Huge green park in Manhattan"],
      ["Brooklyn Bridge", "Walk across for skyline views"],
    ],
    F: [
      ["Katz's Delicatessen", "Famous pastrami sandwiches"],
      ["Joe's Pizza", "Classic New York slice"],
    ],
    O: ["Broadway show", "High Line walk"],
  },
  {
    n: "Rome",
    c: "Italy",
    la: 41.9,
    lo: 12.5,
    L: [
      ["Colosseum", "Ancient Roman amphitheatre"],
      ["Trevi Fountain", "Toss a coin and make a wish"],
      ["Pantheon", "Ancient temple with a giant dome"],
    ],
    F: [
      ["Roscioli", "Well-known deli and Roman restaurant"],
      ["Da Enzo al 29", "Cosy Trastevere trattoria"],
    ],
    O: ["Vatican Museums", "Evening walk in Trastevere"],
  },
  {
    n: "Manila",
    c: "Philippines",
    la: 14.6,
    lo: 120.98,
    L: [
      ["Intramuros", "Spanish-era walled city"],
      ["Rizal Park", "Historic park and national monument"],
      ["Manila Cathedral", "Landmark church in Intramuros"],
    ],
    F: [
      ["Aristocrat Restaurant", "Known for chicken barbecue"],
      [
        "Barbara's Heritage Restaurant",
        "Filipino food with a show, in Intramuros",
      ],
    ],
    O: ["Fort Santiago", "Manila Bay sunset"],
  },
  {
    n: "Cairo",
    c: "Egypt",
    la: 30.04,
    lo: 31.24,
    L: [
      [
        "Pyramids of Giza",
        "The last standing Wonder of the Ancient World",
      ],
      ["Egyptian Museum", "Huge collection of antiquities"],
      ["Khan el-Khalili", "Old bazaar full of crafts"],
    ],
    F: [
      ["Koshary Abou Tarek", "Famous koshari spot"],
      ["Felfela", "Long-running Egyptian restaurant"],
    ],
    O: ["Nile felucca ride", "Islamic Cairo walk"],
  },
  {
    n: "Sydney",
    c: "Australia",
    la: -33.87,
    lo: 151.21,
    L: [
      ["Sydney Opera House", "Sail-roofed harbour icon"],
      ["Sydney Harbour Bridge", "Climb it or walk across"],
      ["Bondi Beach", "Famous surf beach"],
    ],
    F: [
      ["Harry's Café de Wheels", "Legendary meat pies since 1938"],
      ["Quay", "Fine dining with harbour views"],
    ],
    O: ["Bondi to Coogee coastal walk", "Ferry to Manly"],
  },
  {
    n: "Rio de Janeiro",
    c: "Brazil",
    la: -22.91,
    lo: -43.17,
    L: [
      ["Christ the Redeemer", "Statue atop Corcovado"],
      ["Sugarloaf Mountain", "Cable car with bay views"],
      ["Copacabana", "Iconic beachfront"],
    ],
    F: [
      ["Confeitaria Colombo", "Grand historic café"],
      ["Bar do Mineiro", "Local favourite in Santa Teresa"],
    ],
    O: ["Lapa arches", "Tijuca Forest hike"],
  },
];

var $ = function (i) {
    return document.getElementById(i);
  },
  res = $("res"),
  hint = $("hint"),
  pick = $("pick"),
  mq = matchMedia("(prefers-reduced-motion:reduce)"),
  ch = null,
  pin = null,
  anim = 0,
  l3 = false,
  l4 = false,
  H0 = { c: [10, 15], z: 1.25 },
  cur = { c: [10, 15], z: 1.25 },
  HINT = "Drag to move, scroll or pinch to zoom, tap to drop a pin.";

function css(v) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(v)
    .trim();
}

function dist(a, b, c, d) {
  var r = Math.PI / 180,
    x = (c - a) * r,
    y = (d - b) * r,
    h =
      Math.sin(x / 2) * Math.sin(x / 2) +
      Math.cos(a * r) *
        Math.cos(c * r) *
        Math.sin(y / 2) *
        Math.sin(y / 2);
  return 12742 * Math.asin(Math.sqrt(h));
}

function opt() {
  var z = cur.z;
  return {
    backgroundColor: "transparent",
    textStyle: {
      fontFamily: "system-ui,-apple-system,Segoe UI,Roboto,sans-serif",
    },
    tooltip: { trigger: "item", confine: true },
    geo: {
      map: "world",
      roam: true,
      center: cur.c,
      zoom: cur.z,
      scaleLimit: { min: 1, max: 60 },
      itemStyle: {
        areaColor: css("--land"),
        borderColor: css("--card"),
        borderWidth: 0.6,
      },
      emphasis: {
        label: { show: true, color: css("--ink") },
        itemStyle: {
          areaColor: css("--land"),
          borderColor: css("--acc"),
          borderWidth: 1.4,
        },
      },
      label: { show: z >= 4, color: css("--mut"), fontSize: 10 },
      regions: [
        {
          name: "Antarctica",
          itemStyle: { areaColor: "transparent", borderWidth: 0 },
          emphasis: {
            itemStyle: { areaColor: "transparent", borderWidth: 0 },
            label: { show: false },
          },
          label: { show: false },
        },
      ],
    },
    series: [
      {
        name: "Cities",
        type: "scatter",
        coordinateSystem: "geo",
        zlevel: 1,
        data: D.map(function (d) {
          return { name: d.n + ", " + d.c, value: [d.lo, d.la] };
        }),
        symbolSize: 10,
        itemStyle: {
          color: css("--acc"),
          borderColor: "#fff",
          borderWidth: 2,
        },
        label: {
          show: z >= 3,
          formatter: function (p) {
            return p.name.split(",")[0];
          },
          position: "right",
          color: css("--ink"),
          fontWeight: 600,
          fontSize: 12,
          textBorderColor: css("--sea"),
          textBorderWidth: 3,
        },
        animationDuration: 300,
      },
      {
        name: "Pin",
        type: "scatter",
        coordinateSystem: "geo",
        zlevel: 2,
        silent: true,
        data: pin ? [{ value: pin }] : [],
        symbol: "pin",
        symbolSize: 36,
        itemStyle: {
          color: css("--acc2"),
          borderColor: "#fff",
          borderWidth: 1.5,
        },
        animationDuration: 220,
      },
    ],
  };
}

function up() {
  if (ch) ch.setOption(opt());
}

function zoomTo(lo, la, z) {
  if (!ch) return;
  z = Math.max(1, Math.min(60, z));
  var f = { c: cur.c.slice(), z: cur.z },
    t0 = performance.now(),
    id = ++anim,
    dur = mq.matches ? 1 : 450;
  (function step(now) {
    if (id !== anim) return;
    var p = Math.min(1, (now - t0) / dur),
      e = 1 - Math.pow(1 - p, 5);
    cur = {
      c: [f.c[0] + (lo - f.c[0]) * e, f.c[1] + (la - f.c[1]) * e],
      z: f.z * Math.pow(z / f.z, e),
    };
    if (p < 1) {
      ch.setOption({ geo: { center: cur.c, zoom: cur.z } });
      requestAnimationFrame(step);
    } else {
      l3 = cur.z >= 3;
      l4 = cur.z >= 4;
      up();
    }
  })(t0);
}

function hue(s) {
  for (var h = 0, i = 0; i < s.length; i++)
    h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

function th(x, e) {
  return x[2]
    ? '<img class="th" src="' +
        x[2] +
        '" alt="' +
        x[0] +
        '" loading="lazy">'
    : '<div class="th ph" style="--h:' +
        hue(x[0]) +
        '" aria-hidden="true">' +
        e +
        "</div>";
}

function hero(x) {
  return (
    '<figure class="hero' +
    (x[2] ? "" : " ph") +
    '" style="--h:' +
    hue(x[0]) +
    '">' +
    (x[2]
      ? '<img src="' + x[2] + '" alt="' + x[0] + '">'
      : '<span class="big" aria-hidden="true">🏛</span>') +
    "<figcaption>" +
    x[0] +
    (x[2] ? "" : "<small>Photo placeholder</small>") +
    "</figcaption></figure>"
  );
}

function li(a, e) {
  return a
    .map(function (x) {
      return (
        '<li class="it">' +
        th(x, e) +
        "<span>" +
        x[0] +
        "<small>" +
        x[1] +
        "</small></span></li>"
      );
    })
    .join("");
}

function weatherEmoji(code, isDay) {
  if (code === 0) return isDay ? "☀️" : "🌙";
  if (code <= 3) return isDay ? "⛅" : "☁️";
  if (code <= 48) return "🌫️";
  if (code <= 67) return "🌧️";
  if (code <= 77) return "❄️";
  if (code <= 82) return "🌦️";
  if (code >= 95) return "⛈️";
  return "🌡️";
}

function loadWeather(la, lo, elId) {
  var url = "https://api.open-meteo.com/v1/forecast?latitude=" + la + "&longitude=" + lo + "&current=temperature_2m,relative_humidity_2m,weather_code,is_day";
  fetch(url)
    .then(function(r) { return r.json(); })
    .then(function(data) {
      var cur = data && data.current;
      var el = document.getElementById(elId);
      if (!cur || !el) return;
      var temp = Math.round(cur.temperature_2m);
      var emoji = weatherEmoji(cur.weather_code, cur.is_day === 1);
      el.innerHTML = '<span class="weather-pill">' + emoji + ' ' + temp + '°C <small>💧 ' + cur.relative_humidity_2m + '%</small> <span class="weather-live">● Live</span></span>';
    })
    .catch(function() {});
}

function show(lo, la, z) {
  pin = [lo, la];
  hint.textContent =
    "Pin at " + la.toFixed(1) + "°, " + lo.toFixed(1) + "°";
  up();
  var r = D.map(function (d, i) {
    return { i: i, d: dist(lo, la, d.lo, d.la) };
  }).sort(function (a, b) {
    return a.d - b.d;
  });
  var n = r[0],
    c = D[n.i],
    near = n.d <= 600;
  res.hidden = false;
  zoomTo(lo, la, z || (near ? 12 : 7));
  if (near) {
    pick.value = n.i;
    var wId = "w-" + Date.now();
    res.innerHTML =
      '<div class="res-header"><div><span class="badge">' +
      (n.d < 50
        ? "You're right here"
        : Math.round(n.d) + " km from the center") +
      "</span><h2>" +
      c.n +
      ", " +
      c.c +
      '</h2></div><div id="' + wId + '"><span class="weather-pill">⏱️ Loading live weather…</span></div></div>' +
      hero(c.L[0]) +
      '<div class="star"><b>Top landmark:</b> ' +
      c.L[0][0] +
      " – " +
      c.L[0][1] +
      '</div><div class="grid"><div><h3>🏛 Landmarks</h3><ul>' +
      li(c.L, "🏛") +
      "</ul></div><div><h3>🍽 Where to eat</h3><ul>" +
      li(c.F, "🍽") +
      "</ul></div><div><h3>✨ Also nice</h3><ul>" +
      c.O.map(function (x) {
        return "<li>" + x + "</li>";
      }).join("") +
      "</ul></div></div>" +
      snapBox(n.i);
    loadWeather(c.la, c.lo, wId);
    paint();
  } else {
    pick.value = "";
    var wIdDistant = "wd-" + Date.now();
    res.innerHTML =
      '<div class="res-header"><h2>No suggestions here yet</h2><div id="' + wIdDistant + '"><span class="weather-pill">⏱️ Loading weather…</span></div></div><p>This demo only knows 8 cities. Try one of the closest:</p><div class="chips">' +
      r
        .slice(0, 3)
        .map(function (x) {
          return (
            '<button type="button" data-i="' +
            x.i +
            '">' +
            D[x.i].n +
            " (~" +
            Math.round(x.d).toLocaleString() +
            " km)</button>"
          );
        })
        .join("") +
      "</div>";
    loadWeather(la, lo, wIdDistant);
  }
}

D.forEach(function (d, i) {
  var o = document.createElement("option");
  o.value = i;
  o.textContent = d.n + ", " + d.c;
  pick.appendChild(o);
  $("cities").innerHTML += '<option value="' + d.n + '">';
});

function find() {
  var v = $("q").value.trim().toLowerCase();
  if (!v) return;
  var m = D.filter(function (d) {
    return (
      d.n.toLowerCase().indexOf(v) > -1 ||
      d.c.toLowerCase().indexOf(v) > -1
    );
  })[0];
  if (m) return show(m.lo, m.la);
  res.hidden = false;
  res.innerHTML =
    "<h2>No match yet</h2><p>This demo only knows: " +
    D.map(function (d) {
      return d.n;
    }).join(", ") +
    ". Search for any place on Earth comes with the full version.</p>";
}

$("go").addEventListener("click", find);
$("q").addEventListener("keydown", function (e) {
  if (e.key === "Enter") find();
});

pick.addEventListener("change", function () {
  if (pick.value !== "") {
    var d = D[pick.value];
    show(d.lo, d.la);
  }
});

res.addEventListener("click", function (e) {
  var sb = e.target.closest("[data-snap]");
  if (sb) {
    snapCity = +sb.dataset.snap;
    $("file").click();
    return;
  }
  var b = e.target.closest("button[data-i]");
  if (b) {
    var d = D[b.dataset.i];
    show(d.lo, d.la);
  }
});

$("zin").addEventListener("click", function () {
  zoomTo(cur.c[0], cur.c[1], cur.z * 2);
});

$("zout").addEventListener("click", function () {
  zoomTo(cur.c[0], cur.c[1], cur.z / 2);
});

$("clear").addEventListener("click", function () {
  pin = null;
  res.hidden = true;
  pick.value = "";
  hint.textContent = HINT;
  up();
  zoomTo(H0.c[0], H0.c[1], H0.z);
});

var DB = null,
  AS = null,
  UM = null,
  uid = null,
  docs = {},
  mine = [],
  list = [],
  names = {},
  snapCity = 0,
  curCity = 0,
  blob = null,
  viewing = null;

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return "&#" + c.charCodeAt(0) + ";";
  });
}

function ago(t) {
  var m = Math.round((Date.now() - t) / 6e4);
  return m < 1
    ? "just now"
    : m < 60
      ? m + "m ago"
      : m < 1440
        ? Math.round(m / 60) + "h ago"
        : Math.round(m / 1440) + "d ago";
}

function all() {
  var a = mine.slice();
  Object.keys(docs).forEach(function (u) {
    docs[u].forEach(function (x) {
      a.push(Object.assign({ u: u }, x));
    });
  });
  return a.sort(function (a, b) {
    return b.ts - a.ts;
  });
}

function src(x) {
  return x.src || "/_blob/" + encodeURIComponent(x.a);
}

function nm(u) {
  return u === "me" || (uid && u === uid)
    ? "You"
    : names[u] || "A friend";
}

function card(x, sub) {
  return (
    '<button type="button" class="sn" data-k="' +
    list.indexOf(x) +
    '"><img src="' +
    esc(src(x)) +
    '" alt="Snap at ' +
    esc(x.place) +
    '" loading="lazy"><b>' +
    esc(x.place) +
    "</b>" +
    esc(sub) +
    "</button>"
  );
}

function snapBox(i) {
  curCity = i;
  return (
    '<div class="snap"><button type="button" class="pri" data-snap="' +
    i +
    '">📸 I\'ve been here – add a snap</button><p class="hint" id="sc"></p><div class="strip" id="strip"></div></div>'
  );
}

function paint() {
  list = all();
  var here = list.filter(function (x) {
    return x.city === D[curCity].n;
  });
  if ($("strip")) {
    $("strip").innerHTML = here
      .map(function (x) {
        return card(x, nm(x.u) + " · " + ago(x.ts));
      })
      .join("");
    $("sc").textContent = here.length
      ? here.length +
        " snap" +
        (here.length > 1 ? "s" : "") +
        " here so far"
      : "Be the first to snap this place";
  }
  $("dayw").hidden = !list.length;
  $("day").innerHTML = list
    .slice(0, 12)
    .map(function (x) {
      return card(x, x.city + " · " + nm(x.u));
    })
    .join("");
}

function openView(x) {
  if (!x) return;
  viewing = x;
  $("big").src = src(x);
  $("vcap").textContent =
    x.place +
    " · " +
    nm(x.u) +
    " · " +
    ago(x.ts) +
    (x.cap ? " – " + x.cap : "");
  $("vdel").hidden = !(x.src || (uid && x.u === uid));
  $("vw").showModal();
}

async function squash(f) {
  var b = await createImageBitmap(f),
    k = Math.min(1, 1080 / Math.max(b.width, b.height)),
    c = document.createElement("canvas");
  c.width = Math.round(b.width * k);
  c.height = Math.round(b.height * k);
  c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
  return new Promise(function (ok, no) {
    c.toBlob(
      function (x) {
        x ? ok(x) : no();
      },
      "image/jpeg",
      0.82,
    );
  });
}

document.addEventListener("click", function (e) {
  var b = e.target.closest(".sn");
  if (b) openView(list[+b.dataset.k]);
});

$("file").addEventListener("change", async function () {
  var f = this.files[0];
  this.value = "";
  if (!f) return;
  try {
    blob = await squash(f);
  } catch (e) {
    hint.textContent = "That photo couldn't be read. Try another one.";
    return;
  }
  var c = D[snapCity];
  $("prev").src = URL.createObjectURL(blob);
  $("place").innerHTML =
    c.L.map(function (x) {
      return "<option>" + esc(x[0]) + "</option>";
    }).join("") +
    "<option>" +
    esc(c.n) +
    " (somewhere nearby)</option>";
  $("cap").value = "";
  $("msg").textContent =
    DB && AS && uid
      ? "Friends who can open this page will see your snap."
      : "Sharing with friends is off here, so this snap stays on this device for this visit.";
  $("dlg").showModal();
});

$("send").onclick = async function () {
  var b = this;
  b.disabled = true;
  var x = {
    id: Date.now().toString(36),
    city: D[snapCity].n,
    place: $("place").value,
    cap: $("cap").value.trim().slice(0, 140),
    ts: Date.now(),
  };
  try {
    if (DB && AS && uid) {
      var up = await AS.upload(blob);
      x.a = up.id;
      var ref = DB.doc("snaps/" + uid),
        s = await ref.get(),
        a = (s.exists && s.data().items) || [];
      a.unshift(x);
      await ref.set({ items: a.slice(0, 30) });
    } else {
      x.src = URL.createObjectURL(blob);
      x.u = "me";
      mine.unshift(x);
    }
    $("dlg").close();
    paint();
  } catch (e) {
    $("msg").textContent =
      "Couldn't share: " + ((e && e.message) || "please try again");
  }
  b.disabled = false;
};

$("cancel").onclick = function () {
  $("dlg").close();
};

$("vx").onclick = function () {
  $("vw").close();
};

$("vdel").onclick = async function () {
  var x = viewing;
  try {
    if (x.src)
      mine = mine.filter(function (y) {
        return y !== x;
      });
    else {
      var ref = DB.doc("snaps/" + uid),
        s = await ref.get();
      await ref.set({
        items: ((s.data() || {}).items || []).filter(function (y) {
          return y.id !== x.id;
        }),
      });
      try {
        await AS.delete(x.a);
      } catch (e) {}
    }
  } catch (e) {}
  $("vw").close();
  paint();
};

if (window.claude && claude.use) {
  Promise.all([
    claude.use("db"),
    claude.use("assets"),
    claude.use("user"),
  ])
    .then(function (r) {
      DB = r[0];
      AS = r[1];
      UM = r[2];
      return UM && UM.id ? UM.id() : null;
    })
    .then(function (id) {
      uid = id;
      if (DB)
        DB.collection("snaps").onSnapshot(
          function (q) {
            docs = {};
            q.docs.forEach(function (d) {
              var i = (d.data() || {}).items;
              docs[d.id] = Array.isArray(i) ? i : [];
            });
            var ids = Object.keys(docs);
            paint();
            if (UM && ids.length)
              UM.profiles(ids)
                .then(function (p) {
                  ids.forEach(function (u) {
                    if (p[u]) names[u] = p[u].name || "";
                  });
                  paint();
                })
                .catch(function () {});
          },
          function () {},
        );
    })
    .catch(function () {});
}

if (typeof echarts === "undefined") {
  $("map").innerHTML =
    '<p class="hint" style="padding:24px">The map library didn\'t load. Check your connection and refresh the page.</p>';
} else {
  ch = echarts.init($("map"));
  ch.setOption(opt());
  ch.on("georoam", function () {
    anim++;
    var g = ch.getOption().geo[0];
    cur = { c: g.center.slice(), z: g.zoom };
    var a = cur.z >= 3,
      b = cur.z >= 4;
    if (a !== l3 || b !== l4) {
      l3 = a;
      l4 = b;
      up();
    }
  });
  ch.getZr().on("click", function (e) {
    var pt = [e.offsetX, e.offsetY],
      best = null,
      bd = 18;
    D.forEach(function (d) {
      var q = ch.convertToPixel({ geoIndex: 0 }, [d.lo, d.la]);
      if (q) {
        var m = Math.hypot(q[0] - pt[0], q[1] - pt[1]);
        if (m < bd) {
          bd = m;
          best = d;
        }
      }
    });
    if (best) return show(best.lo, best.la);
    var c = ch.convertFromPixel({ geoIndex: 0 }, pt);
    if (
      c &&
      isFinite(c[0]) &&
      isFinite(c[1]) &&
      Math.abs(c[1]) < 85 &&
      Math.abs(c[0]) <= 180
    )
      show(c[0], c[1]);
  });
  new ResizeObserver(function () {
    ch.resize();
  }).observe($("map"));
  matchMedia("(prefers-color-scheme:dark)").addEventListener(
    "change",
    up,
  );
}

