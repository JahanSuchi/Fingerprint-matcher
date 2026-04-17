package com.example.fingerprintmatcher.controller;

import java.io.IOException;
import java.io.ByteArrayOutputStream;
import java.awt.image.BufferedImage;
import java.awt.image.WritableRaster;
import javax.imageio.ImageIO;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.machinezoo.sourceafis.FingerprintImage;
import com.machinezoo.sourceafis.FingerprintMatcher;
import com.machinezoo.sourceafis.FingerprintTemplate;

@RestController
@RequestMapping("/api/fingerprint")
public class FingerprintController {
    // Browser-mediated flow only; no server-to-local bridge dependency

    @PostMapping(value = "/template-from-raw", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<byte[]> templateFromRaw(@RequestBody RawCaptureRequest request) {
        byte[] pngBytes = toPng(request.image, request.width, request.height);
        FingerprintTemplate template = new FingerprintTemplate(
                new FingerprintImage()
                        .dpi(500)
                        .decode(pngBytes));
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(template.toByteArray());
    }

    @PostMapping(value = "/verify-from-raw", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VerifyResponse> verifyFromRaw(@RequestBody VerifyFromRawRequest request) {
        byte[] livePng = toPng(request.liveImage, request.liveWidth, request.liveHeight);
        FingerprintTemplate live = new FingerprintTemplate(new FingerprintImage().dpi(500).decode(livePng));
        FingerprintTemplate provided = new FingerprintTemplate(request.template);
        double score = new FingerprintMatcher().index(provided).match(live);
        boolean verified = score >= 80;
        return ResponseEntity.ok(new VerifyResponse(verified, score));
    }

    @PostMapping(value = "/match", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MatchResponse> matchFingerprints(
            @RequestParam("file1") MultipartFile file1,
            @RequestParam("file2") MultipartFile file2) throws IOException {

        FingerprintTemplate template1 = new FingerprintTemplate(
                new FingerprintImage()
                        .dpi(500)
                        .decode(file1.getBytes()));

        FingerprintTemplate template2 = new FingerprintTemplate(
                new FingerprintImage()
                        .dpi(500)
                        .decode(file2.getBytes()));

        double score = new FingerprintMatcher()
                .index(template1)
                .match(template2);

        boolean match = score >= 80;

        return ResponseEntity.ok(new MatchResponse(score, match));
    }


    

    private static byte[] toPng(byte[] grayBytes, int width, int height) {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_BYTE_GRAY);
        WritableRaster raster = image.getRaster();
        raster.setDataElements(0, 0, width, height, grayBytes);
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            ImageIO.write(image, "PNG", baos);
            return baos.toByteArray();
        } catch (IOException e) {
            throw new RuntimeException("Failed to encode PNG from raw bytes", e);
        }
    }

    public static class VerifyResponse {
        public boolean verified;
        public double score;

        public VerifyResponse(boolean verified, double score) {
            this.verified = verified;
            this.score = score;
        }
    }

    public static class MatchResponse {
        public double score;
        public boolean match;

        public MatchResponse(double score, boolean match) {
            this.score = score;
            this.match = match;
        }
    }

    public static class RawCaptureRequest {
        public byte[] image;
        public int width;
        public int height;
    }

    public static class VerifyFromRawRequest {
        public byte[] template;
        public byte[] liveImage;
        public int liveWidth;
        public int liveHeight;
    }
}
