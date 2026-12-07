/*
 * Portfolio interactions (jQuery).
 * The page is complete without this file. It adds navigation state, scroll
 * reveals, the lattice that turns around the portrait in the hero, the signal
 * rail beside the roles, pointer effects and a few small conveniences.
 * Every moving effect is skipped when the visitor asks for reduced motion.
 */
(function ($) {
  if (!$) return;

  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var raf = window.requestAnimationFrame || function (fn) { return window.setTimeout(fn, 16); };

  $(function () {
    $("html").addClass("js");

    var $header = $(".site-header");
    var $nav = $("#site-nav");
    var $toggle = $(".nav-toggle");

    /* ---------------------------------------------------------------- Menu */

    function setMenu(open) {
      $nav.toggleClass("is-open", open);
      $toggle.attr("aria-expanded", String(open)).text(open ? "Close" : "Menu");
    }

    $toggle.on("click", function () {
      setMenu(!$nav.hasClass("is-open"));
    });

    $nav.on("click", "a", function () {
      setMenu(false);
    });

    $(document).on("keydown", function (event) {
      if (event.key === "Escape" && $nav.hasClass("is-open")) {
        setMenu(false);
        $toggle.trigger("focus");
      }
    });

    /* ------------------------------------- Header hairline and progress bar */

    var scrollQueued = false;

    function onScroll() {
      scrollQueued = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      $header.toggleClass("is-stuck", window.scrollY > 8);
      $header[0].style.setProperty("--progress", max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0);
    }

    $(window).on("scroll resize", function () {
      if (scrollQueued) return;
      scrollQueued = true;
      raf(onScroll);
    });
    onScroll();

    /* ------------------------------------------------- Section in the menu */

    var $links = $nav.find('a[href^="#"]');

    if ("IntersectionObserver" in window) {
      var spy = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            $links
              .removeClass("is-current")
              .removeAttr("aria-current")
              .filter('[href="#' + entry.target.id + '"]')
              .addClass("is-current")
              .attr("aria-current", "true");
          });
        },
        { rootMargin: "-45% 0px -50% 0px" }
      );

      $("#intro, #about")
        .add(
          $links.map(function () {
            return document.querySelector(this.getAttribute("href"));
          })
        )
        .each(function () {
          spy.observe(this);
        });
    }

    /* ------------------------------------------------------ Scroll reveals */

    // Children of a staggered group come in one after another.
    $("[data-stagger]").each(function () {
      $(this)
        .children()
        .each(function (index) {
          this.style.setProperty("--i", index);
        });
    });

    // Titles are split into words so each one can rise out of its own mask.
    $("[data-words]").each(function () {
      var $title = $(this);
      var text = $.trim($title.text().replace(/\s+/g, " "));

      $title.attr("aria-label", text).empty();
      $.each(text.split(" "), function (index, word) {
        var inner = document.createElement("span");
        inner.textContent = word;
        inner.style.setProperty("--i", index);
        $title.append($('<span class="w" aria-hidden="true"></span>').append(inner), " ");
      });
      $title.addClass("is-split");
    });

    // Mono labels type themselves in, left to right. The part still to come keeps its space, so nothing shifts.
    function typeOn(element) {
      var $label = $(element);
      var text = $label.text();
      var duration = Math.min(800, 260 + text.length * 20);
      var start = null;
      var $reader = $('<span class="sr"></span>').text(text);
      var $typed = $('<span aria-hidden="true"></span>');
      var $rest = $('<span class="untyped" aria-hidden="true"></span>').text(text);

      $label.empty().append($reader, $typed, $rest);

      function frame(now) {
        if (start === null) start = now;
        var progress = Math.min(1, (now - start) / duration);
        var settled = Math.floor(progress * text.length);

        $typed.text(text.slice(0, settled));
        $rest.text(text.slice(settled));

        if (progress < 1) {
          raf(frame);
        } else {
          $label.text(text);
        }
      }

      raf(frame);
    }

    var $revealed = $("[data-reveal], [data-stagger], [data-words], [data-typed], [data-ledger]");

    if ("IntersectionObserver" in window && !reduceMotion) {
      var reveal = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            reveal.unobserve(entry.target);
            $(entry.target).addClass("is-in");
            if (entry.target.hasAttribute("data-typed")) typeOn(entry.target);
            if (entry.target.hasAttribute("data-ledger")) countLedger(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
      );

      $revealed.each(function () {
        reveal.observe(this);
      });
    } else {
      $revealed.addClass("is-in");
    }

    /* ------------------------------------- Effects tied to the scroll position */

    var linked = []; // each entry is run once per scrolled frame
    var linkedQueued = false;

    function runLinked() {
      linkedQueued = false;
      for (var i = 0; i < linked.length; i++) linked[i]();
    }

    // About: the opening statement lights up word by word as it is scrolled through.
    var $statement = $(".about__text p").first();

    if ($statement.length && !$statement.children().length && !reduceMotion) {
      var statementWords = $.trim($statement.text().replace(/\s+/g, " ")).split(" ");

      $statement.empty();
      $.each(statementWords, function (index, word) {
        var span = document.createElement("span");
        span.className = "rw";
        span.textContent = word;
        span.style.setProperty("--k", (index / statementWords.length).toFixed(3));
        $statement.append(span, index < statementWords.length - 1 ? " " : "");
      });

      linked.push(function () {
        var box = $statement[0].getBoundingClientRect();
        var view = window.innerHeight;
        var read = Math.min(1, Math.max(0, (view * 0.9 - box.top) / (view * 0.45))) * 1.12;
        $statement[0].style.setProperty("--read", read.toFixed(3));
      });
    }

    // Experience: the rail fills down to a point just below the middle of the screen, lighting each role it passes.
    var $roles = $(".roles");

    if ($roles.length) {
      var $roleItems = $roles.children(".role");

      if (reduceMotion) {
        $roles[0].style.setProperty("--rail", 1);
        $roleItems.addClass("is-lit");
      } else {
        $roles.append('<i class="roles__head" aria-hidden="true"></i>');
        linked.push(function () {
          var box = $roles[0].getBoundingClientRect();
          var reach = Math.min(box.height, Math.max(0, window.innerHeight * 0.62 - box.top));

          $roles[0].style.setProperty("--rail", box.height ? (reach / box.height).toFixed(4) : 0);
          $roles[0].style.setProperty("--rail-px", reach.toFixed(1) + "px");
          $roles.toggleClass("is-live", reach > 0 && reach < box.height);
          $roleItems.each(function () {
            $(this).toggleClass("is-lit", reach >= this.offsetTop + 36);
          });
        });
      }
    }

    if (linked.length) {
      $(window).on("scroll resize load", function () {
        if (linkedQueued) return;
        linkedQueued = true;
        raf(runLinked);
      });
      runLinked();
    }

    /* ------------------------------------- Ledger: count from before to after */

    function formatNumber(value, decimals) {
      return value.toLocaleString("en-AU", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    }

    // Runs once, when the ledger scrolls into view.
    function countLedger(ledger) {
      $(ledger)
        .find("[data-count-to]")
        .each(function (index) {
          var $number = $(this);
          var from = parseFloat($number.attr("data-count-from"));
          var to = parseFloat($number.attr("data-count-to"));
          var decimals = parseInt($number.attr("data-decimals") || "0", 10);
          var prefix = $number.attr("data-prefix") || "";
          var suffix = $number.attr("data-suffix") || "";
          var finalText = $number.text();

          $number.text(prefix + formatNumber(from, decimals) + suffix);

          window.setTimeout(function () {
            var duration = 1100;
            var begin = null;

            function frame(time) {
              if (begin === null) begin = time;
              var progress = Math.min(1, (time - begin) / duration);
              var eased = 1 - Math.pow(1 - progress, 4);

              if (progress < 1) {
                $number.text(prefix + formatNumber(from + (to - from) * eased, decimals) + suffix);
                raf(frame);
              } else {
                $number.text(finalText);
              }
            }

            raf(frame);
          }, 900 + index * 160); // matches the CSS delay of the figure
        });
    }

    /* --------------------------------------- Hero lattice around the portrait */

    (function () {
      var canvas = document.querySelector(".hero__canvas");
      var core = document.querySelector(".core");
      if (!canvas || !core || !canvas.getContext) return;

      var context = canvas.getContext("2d");
      var stage = canvas.parentNode;
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      var names = ["Databricks", "Snowflake", "AWS", "dbt", "Terraform", "PySpark", "Delta Lake", "Data Vault", "Kimball", "LLMs"];
      var TAU = Math.PI * 2;
      var nodes = [];
      var edges = [];
      var links = [];
      var pulses = [];
      var built = 0;
      var width = 0;
      var height = 0;
      var centreX = 0;
      var centreY = 0;
      var coreRadius = 0;
      var radius = 0;
      var net = "138, 164, 255";
      var hot = "110, 231, 255";
      var visible = true;
      var running = false;
      var origin = window.performance ? performance.now() : 0;
      var last = origin;
      var yaw = 0.6;
      var sinceSpawn = 0;
      var lean = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 };

      function clamp(value) {
        return value < 0 ? 0 : value > 1 ? 1 : value;
      }

      // Colours come from the stylesheet, so each dark tone brings its own.
      function readColours() {
        var style = window.getComputedStyle(stage);
        var a = $.trim(style.getPropertyValue("--net-rgb"));
        var b = $.trim(style.getPropertyValue("--hot-rgb"));
        if (a) net = a.split(/\s+/).join(", ");
        if (b) hot = b.split(/\s+/).join(", ");
      }

      // Points spread evenly over a sphere, each tied to its three nearest neighbours.
      function build(count) {
        var golden = Math.PI * (3 - Math.sqrt(5));
        var seen = {};
        var i, j, y, ring, theta, shell, near, a, b, low, high;

        nodes = [];
        edges = [];
        links = [];
        pulses = [];

        for (i = 0; i < count; i++) {
          y = 1 - (i / (count - 1)) * 2;
          ring = Math.sqrt(1 - y * y);
          theta = golden * i;
          shell = 0.86 + (((i * 7919) % 101) / 100) * 0.28; // uneven shell, so the sphere has some depth
          nodes.push({
            x: Math.cos(theta) * ring * shell,
            y: y * shell,
            z: Math.sin(theta) * ring * shell,
            name: "",
            heat: 0,
            sx: 0,
            sy: 0,
            depth: 0,
            alpha: 0
          });
          links.push([]);
        }

        for (i = 0; i < names.length; i++) {
          nodes[Math.floor(((i + 0.5) * count) / names.length)].name = names[i];
        }

        for (i = 0; i < count; i++) {
          near = [];
          a = nodes[i];
          for (j = 0; j < count; j++) {
            if (j === i) continue;
            b = nodes[j];
            near.push({ index: j, gap: (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y) + (a.z - b.z) * (a.z - b.z) });
          }
          near.sort(function (p, q) {
            return p.gap - q.gap;
          });
          for (j = 0; j < 3; j++) {
            low = Math.min(i, near[j].index);
            high = Math.max(i, near[j].index);
            if (seen[low + "-" + high]) continue;
            seen[low + "-" + high] = true;
            links[low].push(edges.length);
            links[high].push(edges.length);
            edges.push({ a: low, b: high });
          }
        }

        built = count;
      }

      // The stage can change size and the portrait can move (fonts loading, rotation), so measure every frame.
      function measure() {
        var box = stage.getBoundingClientRect();
        var coreBox = core.getBoundingClientRect();
        var count;

        if (Math.abs(box.width - width) > 0.5 || Math.abs(box.height - height) > 0.5) {
          width = box.width;
          height = box.height;
          canvas.width = Math.round(width * ratio);
          canvas.height = Math.round(height * ratio);
          context.setTransform(ratio, 0, 0, ratio, 0, 0);
          readColours();
        }

        centreX = coreBox.left - box.left + coreBox.width / 2;
        centreY = coreBox.top - box.top + coreBox.height / 2;
        coreRadius = core.offsetWidth / 2;
        radius = Math.max(coreRadius * 1.7, Math.min(width * 0.4, coreRadius * 2.5, centreY - 6));

        count = width < 700 ? 56 : 96;
        if (count !== built) build(count);
      }

      function hop(pulse) {
        var options = links[pulse.to];
        var edge = edges[options[Math.floor(Math.random() * options.length)]];
        var next = edge.a === pulse.to ? edge.b : edge.a;

        pulse.from = pulse.to;
        pulse.to = next;
        pulse.t = 0;
      }

      function draw(now) {
        var time = ((now || 0) - origin) / 1000;
        var step = Math.min(0.05, Math.max(0, ((now || 0) - last) / 1000));
        var grow, size, cosY, sinY, cosX, sinX, i, node, x, y, z, scale, distance, quiet, edge, a, b, alpha, pulse, label, textX;

        last = now || 0;
        measure();

        // The lattice opens out from the portrait as the page loads.
        grow = reduceMotion ? 1 : 1 - Math.pow(1 - clamp(time / 1.9), 3);
        size = radius * (0.5 + 0.5 * grow);

        if (!reduceMotion) yaw += step * 0.17;
        lean.yaw += (lean.targetYaw - lean.yaw) * 0.06;
        lean.pitch += (lean.targetPitch - lean.pitch) * 0.06;
        cosY = Math.cos(yaw + lean.yaw);
        sinY = Math.sin(yaw + lean.yaw);
        cosX = Math.cos(0.34 + lean.pitch);
        sinX = Math.sin(0.34 + lean.pitch);

        context.clearRect(0, 0, width, height);

        for (i = 0; i < nodes.length; i++) {
          node = nodes[i];
          x = node.x * cosY + node.z * sinY;
          z = node.z * cosY - node.x * sinY;
          y = node.y * cosX - z * sinX;
          z = node.y * sinX + z * cosX;
          scale = 1 / (1 - z * 0.18);
          node.sx = centreX + x * size * scale;
          node.sy = centreY + y * size * scale;
          node.depth = z;

          // Fade out at the portrait's edge, and stay quiet behind the name and the headline.
          distance = Math.sqrt((node.sx - centreX) * (node.sx - centreX) + (node.sy - centreY) * (node.sy - centreY));
          quiet = node.sy > centreY + coreRadius ? Math.max(0.26, 1 - (node.sy - centreY - coreRadius) / 60) : 1;
          quiet *= 0.3 + 0.7 * clamp((node.sy - 14) / 70); // and under the menu
          node.alpha = grow * quiet * clamp((distance - coreRadius - 8) / 30) * (0.32 + 0.68 * clamp((z + 1.14) / 2.28));
        }

        context.lineWidth = 1;
        for (i = 0; i < edges.length; i++) {
          edge = edges[i];
          a = nodes[edge.a];
          b = nodes[edge.b];
          alpha = Math.min(a.alpha, b.alpha) * 0.62;
          if (alpha < 0.02) continue;
          context.strokeStyle = "rgba(" + net + ", " + alpha.toFixed(3) + ")";
          context.beginPath();
          context.moveTo(a.sx, a.sy);
          context.lineTo(b.sx, b.sy);
          context.stroke();
        }

        // Signals hop from node to node; each arrival lights its node for a moment.
        if (!reduceMotion) {
          sinceSpawn += step;
          if (sinceSpawn > 0.2 && pulses.length < 16) {
            sinceSpawn = 0;
            pulse = { from: 0, to: Math.floor(Math.random() * nodes.length), t: 0, hops: 3 + Math.floor(Math.random() * 5) };
            hop(pulse);
            pulses.push(pulse);
          }

          for (i = pulses.length - 1; i >= 0; i--) {
            pulse = pulses[i];
            pulse.t += step / 0.5;
            if (pulse.t >= 1) {
              nodes[pulse.to].heat = 1;
              pulse.hops -= 1;
              if (pulse.hops <= 0) {
                pulses.splice(i, 1);
                continue;
              }
              hop(pulse);
            }
            a = nodes[pulse.from];
            b = nodes[pulse.to];
            alpha = Math.min(1, Math.min(a.alpha, b.alpha) * 2.2);
            if (alpha < 0.03) continue;
            x = a.sx + (b.sx - a.sx) * pulse.t;
            y = a.sy + (b.sy - a.sy) * pulse.t;
            context.strokeStyle = "rgba(" + hot + ", " + (alpha * 0.8).toFixed(3) + ")";
            context.lineWidth = 1.4;
            context.beginPath();
            context.moveTo(a.sx + (b.sx - a.sx) * Math.max(0, pulse.t - 0.35), a.sy + (b.sy - a.sy) * Math.max(0, pulse.t - 0.35));
            context.lineTo(x, y);
            context.stroke();
            context.fillStyle = "rgba(" + hot + ", " + alpha.toFixed(3) + ")";
            context.beginPath();
            context.arc(x, y, 1.9, 0, TAU);
            context.fill();
          }
          context.lineWidth = 1;
        }

        context.font = '500 11px "IBM Plex Mono", ui-monospace, Menlo, monospace';
        context.textBaseline = "middle";

        for (i = 0; i < nodes.length; i++) {
          node = nodes[i];
          if (node.heat > 0) node.heat = Math.max(0, node.heat - step * 1.7);
          if (node.alpha < 0.02) continue;

          scale = (node.name ? 2.5 : 1.5) * (0.75 + 0.5 * clamp((node.depth + 1) / 2));
          if (node.heat > 0) {
            context.fillStyle = "rgba(" + hot + ", " + (node.heat * node.alpha * 0.28).toFixed(3) + ")";
            context.beginPath();
            context.arc(node.sx, node.sy, scale + 6 * node.heat, 0, TAU);
            context.fill();
          }
          context.fillStyle = "rgba(" + (node.heat > 0.4 ? hot : net) + ", " + Math.min(1, node.alpha * 1.25).toFixed(3) + ")";
          context.beginPath();
          context.arc(node.sx, node.sy, scale, 0, TAU);
          context.fill();

          // Stack names ride on the near side of the sphere, above the name line.
          if (!node.name || node.sy > centreY + coreRadius - 6 || node.sy < 84) continue;
          alpha = node.alpha * clamp((node.depth + 0.1) / 0.45);
          if (alpha < 0.05) continue;
          label = node.name.toUpperCase();
          a = context.measureText(label).width;
          textX = node.sx >= centreX ? node.sx + 9 : node.sx - 9 - a;
          if (textX < 8 || textX + a > width - 8) continue;
          context.fillStyle = "rgba(233, 237, 245, " + Math.min(0.95, alpha * 1.3).toFixed(3) + ")";
          context.textAlign = "left";
          context.fillText(label, textX, node.sy);
        }

        if (running) raf(draw);
      }

      function setRunning(next) {
        if (next === running) return;
        running = next;
        if (running) {
          last = window.performance ? performance.now() : 0;
          raf(draw);
        }
      }

      if (reduceMotion) {
        // One still frame, redrawn when the layout changes.
        draw(origin);
        $(window).on("resize load", function () {
          draw(origin);
        });
        return;
      }

      // The sphere leans towards the pointer.
      if (finePointer) {
        $(stage)
          .on("mousemove", function (event) {
            var box = stage.getBoundingClientRect();
            lean.targetYaw = ((event.clientX - box.left) / box.width - 0.5) * 1.1;
            lean.targetPitch = ((event.clientY - box.top) / box.height - 0.5) * 0.6;
          })
          .on("mouseleave", function () {
            lean.targetYaw = 0;
            lean.targetPitch = 0;
          });
      }

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          setRunning(visible && !document.hidden);
        }).observe(stage);
      }

      $(document).on("visibilitychange", function () {
        setRunning(visible && !document.hidden);
      });

      setRunning(true);
    })();

    /* -------------------------------------------------------- Pointer effects */

    if (finePointer && !reduceMotion) {
      // Spotlight that follows the pointer across the dark bands.
      $("[data-spot]").on("mousemove", function (event) {
        var box = this.getBoundingClientRect();
        this.style.setProperty("--mx", (event.clientX - box.left).toFixed(0) + "px");
        this.style.setProperty("--my", (event.clientY - box.top).toFixed(0) + "px");
      });

      // Light inside each lineage stage and each project row.
      $(".stage, .project").on("mousemove", function (event) {
        var box = this.getBoundingClientRect();
        this.style.setProperty("--x", (event.clientX - box.left).toFixed(0) + "px");
        this.style.setProperty("--y", (event.clientY - box.top).toFixed(0) + "px");
      });

      // Lineage stages tilt towards the pointer.
      $(".stage")
        .on("mousemove", function (event) {
          var box = this.getBoundingClientRect();
          var tiltX = ((event.clientY - box.top) / box.height - 0.5) * -7;
          var tiltY = ((event.clientX - box.left) / box.width - 0.5) * 9;
          this.style.transform =
            "perspective(700px) rotateX(" + tiltX.toFixed(2) + "deg) rotateY(" + tiltY.toFixed(2) + "deg) translateY(-4px)";
        })
        .on("mouseleave", function () {
          this.style.transform = "";
        });

      // A dot grid and a faint light follow the pointer over the paper sections.
      (function () {
        var aura = document.createElement("i");
        var at = { x: 0, y: 0, targetX: 0, targetY: 0, on: false };

        aura.className = "aura";
        aura.setAttribute("aria-hidden", "true");
        document.body.appendChild(aura);

        var frame = function () {
          if (!at.on) return;
          at.x += (at.targetX - at.x) * 0.2;
          at.y += (at.targetY - at.y) * 0.2;
          aura.style.transform = "translate3d(" + at.x.toFixed(1) + "px, " + at.y.toFixed(1) + "px, 0)";
          // Shift the grid against the movement, so the dots stay where they are on the page.
          aura.style.backgroundPosition =
            (-((((at.x - 280) % 26) + 26) % 26)).toFixed(1) +
            "px " +
            (-((((at.y + window.scrollY - 280) % 26) + 26) % 26)).toFixed(1) +
            "px, 0 0";
          raf(frame);
        };

        $(document).on("mousemove", function (event) {
          at.targetX = event.clientX;
          at.targetY = event.clientY;
          if (at.on) return;
          at.x = at.targetX;
          at.y = at.targetY;
          at.on = true;
          $(aura).addClass("is-on");
          raf(frame);
        });

        $(document.documentElement).on("mouseleave", function () {
          at.on = false;
          $(aura).removeClass("is-on");
        });
      })();

      // Buttons lean towards the pointer.
      $("[data-magnetic]")
        .on("mousemove", function (event) {
          var box = this.getBoundingClientRect();
          var x = (event.clientX - box.left - box.width / 2) * 0.22;
          var y = (event.clientY - box.top - box.height / 2) * 0.34;
          this.style.transform = "translate(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px)";
        })
        .on("mouseleave", function () {
          this.style.transform = "";
        });
    }

    /* ------------------------------------------------------------ Stack table */

    var $matrix = $("#matrix");
    var $cols = $matrix.find("col");

    $matrix
      .on("mouseenter focusin", "thead th, tbody td", function () {
        var index = $(this).index();
        $cols.removeClass("is-hot");
        if (index > 0) $cols.eq(index).addClass("is-hot");
      })
      .on("mouseleave focusout", function () {
        $cols.removeClass("is-hot");
      });

    // On small screens the table shows one role at a time, picked with these buttons.
    var $tabs = $('<div class="matrix-tabs" role="group" aria-label="Show the stack for one role"></div>');

    $matrix
      .find("thead th")
      .slice(1)
      .each(function (index) {
        $('<button type="button"></button>')
          .text($(this).find("a").text())
          .attr("aria-pressed", index === 0 ? "true" : "false")
          .data("col", index + 1)
          .appendTo($tabs);
      });

    $tabs.insertBefore(".matrix-scroll").on("click", "button", function () {
      var $button = $(this);
      $tabs.find("button").attr("aria-pressed", "false");
      $button.attr("aria-pressed", "true");
      $matrix.attr("data-col", $button.data("col"));
    });

    /* ----------------------------------------------------------- Conveniences */

    if (navigator.clipboard && window.isSecureContext) {
      $("[data-copy]")
        .prop("hidden", false)
        .on("click", function () {
          var $button = $(this);
          navigator.clipboard.writeText($button.attr("data-copy")).then(function () {
            $button.text("Copied");
            window.setTimeout(function () {
              $button.text("Copy");
            }, 1600);
          });
        });
    }

    // Local time in Melbourne, for people writing from another timezone.
    var $clock = $("#melbourne-time");

    if ($clock.length && window.Intl && Intl.DateTimeFormat) {
      try {
        var format = new Intl.DateTimeFormat("en-AU", {
          timeZone: "Australia/Melbourne",
          weekday: "short",
          hour: "numeric",
          minute: "2-digit"
        });
        var tick = function () {
          $clock.text(format.format(new Date()));
        };
        tick();
        window.setInterval(tick, 30000);
        $("#clock-row").prop("hidden", false);
      } catch (error) {
        /* Timezone data missing: leave the row hidden. */
      }
    }

    // The same clock with seconds, as a readout in the corner of the hero.
    var $hudTime = $("#hud-time");

    if ($hudTime.length && window.Intl && Intl.DateTimeFormat) {
      try {
        var hudFormat = new Intl.DateTimeFormat("en-AU", {
          timeZone: "Australia/Melbourne",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false
        });
        var hudTick = function () {
          $hudTime.text(hudFormat.format(new Date()));
        };
        hudTick();
        window.setInterval(hudTick, 1000);
        $("#hud-clock").prop("hidden", false);
      } catch (error) {
        /* Timezone data missing: leave the readout hidden. */
      }
    }

    $("#year").text(new Date().getFullYear());
  });
})(window.jQuery);
