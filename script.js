/*
 * Portfolio interactions (jQuery).
 * The page is complete without this file. It adds navigation state, scroll
 * reveals, the hero dot grid, pointer effects and a few small conveniences.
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

    // Mono labels resolve out of random characters, left to right.
    function scramble(element) {
      var $label = $(element);
      var text = $label.text();
      var glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/_<>";
      var duration = 900;
      var start = null;
      var $reader = $('<span class="sr"></span>').text(text);
      var $effect = $('<span aria-hidden="true"></span>');

      $label.empty().append($reader, $effect);

      function frame(now) {
        if (start === null) start = now;
        var progress = Math.min(1, (now - start) / duration);
        var settled = Math.floor(progress * text.length);
        var output = text.slice(0, settled);

        for (var i = settled; i < text.length; i++) {
          output += text.charAt(i) === " " ? " " : glyphs.charAt(Math.floor(Math.random() * glyphs.length));
        }
        $effect.text(output);

        if (progress < 1) {
          raf(frame);
        } else {
          $label.text(text);
        }
      }

      raf(frame);
    }

    var $revealed = $("[data-reveal], [data-stagger], [data-words], [data-scramble]");

    if ("IntersectionObserver" in window && !reduceMotion) {
      var reveal = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            reveal.unobserve(entry.target);
            $(entry.target).addClass("is-in");
            if (entry.target.hasAttribute("data-scramble")) scramble(entry.target);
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

    /* ------------------------------------- Ledger: count from before to after */

    function formatNumber(value, decimals) {
      return value.toLocaleString("en-AU", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    }

    if (!reduceMotion) {
      $("[data-count-to]").each(function (index) {
        var $number = $(this);
        var from = parseFloat($number.attr("data-count-from"));
        var to = parseFloat($number.attr("data-count-to"));
        var decimals = parseInt($number.attr("data-decimals") || "0", 10);
        var prefix = $number.attr("data-prefix") || "";
        var suffix = $number.attr("data-suffix") || "";
        var finalText = $number.text();
        var startAt = 1550 + index * 160; // matches the CSS delay of the figure
        var now = window.performance ? performance.now() : 0;

        // Too late to line up with the load sequence: leave the final figure alone.
        if (now > startAt + 250) return;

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
        }, Math.max(0, startAt - now));
      });
    }

    /* ------------------------------------------------ Hero dot grid (canvas) */

    (function () {
      var canvas = document.querySelector(".hero__canvas");
      if (!canvas || !canvas.getContext) return;

      var context = canvas.getContext("2d");
      var hero = canvas.parentNode;
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      var gap = 28;
      var width = 0;
      var height = 0;
      var visible = true;
      var running = false;
      var origin = window.performance ? performance.now() : 0;
      var pointer = { x: -999, y: -999, targetX: -999, targetY: -999 };

      function resize() {
        var box = hero.getBoundingClientRect();
        width = box.width;
        height = box.height;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
      }

      function draw(now) {
        var time = ((now || 0) - origin) / 1000;
        var x, y, wave, crest, dx, dy, distance, near, fade, radius, alpha;

        pointer.x += (pointer.targetX - pointer.x) * 0.14;
        pointer.y += (pointer.targetY - pointer.y) * 0.14;
        context.clearRect(0, 0, width, height);

        // Resting dots in one pass.
        context.fillStyle = "rgba(11, 19, 34, 0.13)";
        context.beginPath();
        for (y = gap / 2; y < height; y += gap) {
          for (x = gap / 2; x < width; x += gap) {
            context.moveTo(x + 1, y);
            context.arc(x, y, 1, 0, 6.2832);
          }
        }
        context.fill();

        // A wave travels left to right, like a batch moving through; the pointer lifts nearby dots.
        for (y = gap / 2; y < height; y += gap) {
          for (x = gap / 2; x < width; x += gap) {
            wave = Math.sin(x * 0.011 + y * 0.006 - time * 1.15);
            crest = wave > 0 ? Math.pow(wave, 10) : 0;
            dx = x - pointer.x;
            dy = y - pointer.y;
            distance = Math.sqrt(dx * dx + dy * dy);
            near = distance < 170 ? Math.pow(1 - distance / 170, 2) : 0;
            if (crest < 0.04 && near < 0.02) continue;

            // Quieter behind the headline, stronger towards the right edge, calmer on narrow screens.
            fade = (0.3 + 0.7 * Math.min(1, x / (width * 0.7))) * (width < 700 ? 0.55 : 1);
            radius = 1 + crest * 1.1 * fade + near * 2.1;
            alpha = Math.min(0.8, crest * 0.3 * fade + near * 0.5);

            context.fillStyle = "rgba(31, 63, 214, " + alpha.toFixed(3) + ")";
            context.beginPath();
            context.arc(x, y, radius, 0, 6.2832);
            context.fill();
          }
        }

        if (running) raf(draw);
      }

      function setRunning(next) {
        if (next === running) return;
        running = next;
        if (running) raf(draw);
      }

      resize();
      $(window).on("resize", function () {
        resize();
        if (!running) draw(origin);
      });

      if (reduceMotion) {
        draw(origin); // a still grid, no wave
        return;
      }

      if (finePointer) {
        $(hero)
          .on("mousemove", function (event) {
            var box = hero.getBoundingClientRect();
            pointer.targetX = event.clientX - box.left;
            pointer.targetY = event.clientY - box.top;
          })
          .on("mouseleave", function () {
            pointer.targetX = -999;
            pointer.targetY = -999;
          });
      }

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          setRunning(visible && !document.hidden);
        }).observe(hero);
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

      // Light inside each lineage stage.
      $(".stage").on("mousemove", function (event) {
        var box = this.getBoundingClientRect();
        this.style.setProperty("--x", (event.clientX - box.left).toFixed(0) + "px");
        this.style.setProperty("--y", (event.clientY - box.top).toFixed(0) + "px");
      });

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

    $("#year").text(new Date().getFullYear());
  });
})(window.jQuery);
