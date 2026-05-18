package com.webinsight.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ProxyConfig {

    @Value("${app.proxy.host:127.0.0.1}")
    private String proxyHost;

    @Value("${app.proxy.port:7890}")
    private int proxyPort;

    @Value("${app.proxy.enabled:true}")
    private boolean enabled;

    @PostConstruct
    public void configureProxy() {
        if (!enabled) return;
        System.setProperty("http.proxyHost", proxyHost);
        System.setProperty("http.proxyPort", String.valueOf(proxyPort));
        System.setProperty("https.proxyHost", proxyHost);
        System.setProperty("https.proxyPort", String.valueOf(proxyPort));
        System.setProperty("http.nonProxyHosts", "localhost|127.0.0.1|192.168.*|10.*|172.16.*");
    }
}