document.addEventListener("DOMContentLoaded", () => {
  // 1. Rimuove la classe preload dopo il primo frame per evitare transizioni al caricamento
  requestAnimationFrame(() => {
    document.body.classList.remove("preload");
  });

  // Helper sicuro per localStorage
  const safeSetTheme = (theme) => {
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Ignora errori in modalità privata/restrittiva
    }
  };

  // 2. Gestione Dark Mode sincronizzato con lo script in <head>
  const themeToggle = document.getElementById("theme-toggle");
  const root = document.documentElement;
  const themeIcon = themeToggle ? themeToggle.querySelector("i") : null;

  const syncThemeIcon = (isDark) => {
    if (themeIcon) {
      themeIcon.classList.toggle("fa-sun", isDark);
      themeIcon.classList.toggle("fa-moon", !isDark);
    }
    if (themeToggle) {
      themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
      themeToggle.setAttribute("aria-pressed", String(isDark));
    }
  };

  syncThemeIcon(root.classList.contains("dark-mode"));

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const isDark = root.classList.toggle("dark-mode");
      safeSetTheme(isDark ? "dark" : "light");
      syncThemeIcon(isDark);
    });
  }

  // 3. Menu Hamburger mobile/tablet
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const navLinks = document.querySelector(".nav-links");
  const navControls = document.querySelector(".nav-controls");
  const menuIcon = mobileMenuBtn ? mobileMenuBtn.querySelector("i") : null;

  if (mobileMenuBtn && navLinks) {
    const closeMenu = () => {
      navLinks.classList.remove("show");
      if (navControls) navControls.classList.remove("show");
      mobileMenuBtn.setAttribute("aria-expanded", "false");
      mobileMenuBtn.setAttribute("aria-label", "Open menu");
      if (menuIcon) {
        menuIcon.classList.remove("fa-xmark");
        menuIcon.classList.add("fa-bars");
      }
    };

    mobileMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = navLinks.classList.toggle("show");
      if (navControls) navControls.classList.toggle("show", isOpen);
      mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
      mobileMenuBtn.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");

      if (menuIcon) {
        menuIcon.classList.toggle("fa-xmark", isOpen);
        menuIcon.classList.toggle("fa-bars", !isOpen);
      }
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".navbar") && navLinks.classList.contains("show")) {
        closeMenu();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navLinks.classList.contains("show")) {
        closeMenu();
        mobileMenuBtn.focus();
      }
    });
  }

  // 4. Animazione fade-in allo scroll con IntersectionObserver
  const fadeElements = document.querySelectorAll(".fade-in");

  if (fadeElements.length > 0) {
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.05, rootMargin: "0px 0px 60px 0px" }
      );

      fadeElements.forEach((el) => observer.observe(el));
    } else {
      fadeElements.forEach((el) => el.classList.add("visible"));
    }
  }

  // 5. Selezione Pacchetto, Consenso Obbligatorio (CGV + Recesso UE) e Pagamenti
  const consentBox = document.getElementById("booking-consent-box");

  if (consentBox) {
    const packageSelect = document.getElementById("package-select");
    const pricingCards = document.querySelectorAll(".pricing-card");
    const acceptCgv = document.getElementById("accept-cgv");
    const acceptWithdrawal = document.getElementById("accept-withdrawal");
    const consentWarning = document.getElementById("consent-warning");
    const paymentButtons = document.querySelectorAll(".payment-btn");
    const paypalBtn = document.getElementById("btn-paypal");
    const wiseBtn = document.getElementById("btn-wise");
    const bankEmailBtn = document.getElementById("btn-bank-email");
    const openCgvLink = document.getElementById("open-cgv-link");
    const cgvDetails = document.getElementById("cgv-details");

    // Salva gli URL originali in data-href per poter rimuovere href quando disabilitato
    paymentButtons.forEach((btn) => {
      if (btn.getAttribute("href")) {
        btn.dataset.href = btn.getAttribute("href");
      }
    });

    const isConsentComplete = () => Boolean(acceptCgv?.checked && acceptWithdrawal?.checked);

    const applyButtonUrls = () => {
      const enabled = isConsentComplete();
      paymentButtons.forEach((btn) => {
        btn.classList.toggle("is-disabled", !enabled);
        btn.setAttribute("aria-disabled", String(!enabled));
        if (enabled && btn.dataset.href) {
          btn.setAttribute("href", btn.dataset.href);
        } else {
          btn.removeAttribute("href");
          btn.setAttribute("tabindex", "0");
        }
      });
    };

    const updateBookingLinks = () => {
      if (!packageSelect) return;
      const selectedOption = packageSelect.options[packageSelect.selectedIndex];
      const pkgName = selectedOption.value;
      const pkgPrice = selectedOption.dataset.price;

      // Aggiorna stato visivo delle card
      pricingCards.forEach((card) => {
        const isSelected = card.dataset.package === pkgName;
        card.classList.toggle("selected-package", isSelected);
        const btn = card.querySelector(".select-package-btn");
        if (btn) {
          btn.classList.toggle("btn-primary", isSelected);
          btn.classList.toggle("btn-outline", !isSelected);
          btn.setAttribute("aria-pressed", String(isSelected));
          btn.textContent = isSelected ? "Selected" : `Select ${card.querySelector("h3").textContent}`;
        }
      });

      // Aggiorna link PayPal con importo dinamico
      if (paypalBtn) {
        const baseUrl = paypalBtn.dataset.baseUrl;
        paypalBtn.dataset.href = `${baseUrl}/${pkgPrice}EUR`;
        paypalBtn.innerHTML = `<i class="fa-brands fa-paypal" aria-hidden="true"></i> Pay €${pkgPrice} with PayPal`;
      }

      // Aggiorna etichetta Wise con importo dinamico
      if (wiseBtn) {
        wiseBtn.innerHTML = `<i class="fa-solid fa-money-bill-transfer" aria-hidden="true"></i> Pay €${pkgPrice} via Wise`;
      }

      // Precompila email di conferma con prova scritta del consenso CGV + rinuncia recesso
      if (bankEmailBtn) {
        const subject = encodeURIComponent(`Lesson Booking Confirmation — ${pkgName}`);
        const body = encodeURIComponent(
          `Hello Emmy,\n\n` +
          `I would like to book the following option: ${pkgName} (€${pkgPrice}).\n\n` +
          `Payment method (PayPal / Wise / Bank Transfer): \n` +
          `(Please send me your bank details if paying by bank transfer, or find my payment receipt attached.)\n\n` +
          `Confirmed declarations:\n` +
          `[x] I have read and accept the Terms & Conditions of Sale (CGV), including the cancellation policy and 1-year validity.\n` +
          `[x] I agree that the service begins before the end of the 14-day withdrawal period and I expressly waive my right of withdrawal.\n\n` +
          `Thank you!`
        );
        bankEmailBtn.dataset.href = `mailto:nicolleemmy@gmail.com?subject=${subject}&body=${body}`;
      }

      applyButtonUrls();
    };

    const syncConsentState = () => {
      applyButtonUrls();
      if (isConsentComplete() && consentWarning) {
        consentWarning.textContent = "";
      }
    };

    const handleBlockedPayment = (e) => {
      if (!isConsentComplete()) {
        e.preventDefault();
        if (consentWarning) {
          consentWarning.textContent = "Please tick both required boxes above before proceeding to payment.";
        }
        const firstUnchecked = !acceptCgv?.checked ? acceptCgv : acceptWithdrawal;
        firstUnchecked?.focus();
      }
    };

    pricingCards.forEach((card) => {
      const btn = card.querySelector(".select-package-btn");
      if (btn && packageSelect) {
        btn.addEventListener("click", () => {
          packageSelect.value = card.dataset.package;
          updateBookingLinks();
          document.getElementById("booking-step")?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    });

    packageSelect?.addEventListener("change", updateBookingLinks);
    acceptCgv?.addEventListener("change", syncConsentState);
    acceptWithdrawal?.addEventListener("change", syncConsentState);

    paymentButtons.forEach((btn) => {
      btn.addEventListener("click", handleBlockedPayment);
      btn.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && !isConsentComplete()) {
          handleBlockedPayment(e);
        }
      });
    });

    openCgvLink?.addEventListener("click", () => {
      if (cgvDetails) cgvDetails.open = true;
    });

    updateBookingLinks();
  }
});