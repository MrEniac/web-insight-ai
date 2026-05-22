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

    @Value("${app.proxy.enabled:false}")
    private boolean enabled;

    @PostConstruct
    public void configureProxy() {
        if (!enabled) return;
        System.setProperty("http.proxyHost", proxyHost);
        System.setProperty("http.proxyPort", String.valueOf(proxyPort));
        System.setProperty("https.proxyHost", proxyHost);
        System.setProperty("https.proxyPort", String.valueOf(proxyPort));
        System.setProperty("http.nonProxyHosts", "localhost|127.0.0.1|192.168.*|10.*|172.16.*|172.17.*|172.18.*|172.19.*|172.20.*|172.21.*|172.22.*|172.23.*|172.24.*|172.25.*|172.26.*|172.27.*|172.28.*|172.29.*|172.30.*|172.31.*|*.local|*.internal");
    }
}