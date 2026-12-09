"""Bounded, read-only HTTP byte ranges for inspecting a public HDF5 product."""
import hashlib
import io
import time
import urllib.request


class RangeReader(io.RawIOBase):
    def __init__(self, url, size, max_bytes=16_000_000, max_seconds=180, block_size=65536):
        self.url = url
        self.size = size
        self.max_bytes = max_bytes
        self.deadline = time.monotonic() + max_seconds
        self.block_size = block_size
        self.position = 0
        self.downloaded = 0
        self.cache = {}
        self.receipts = []
        self.etag = None

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.position

    def seek(self, offset, whence=0):
        position = offset if whence == 0 else self.position + offset if whence == 1 else self.size + offset if whence == 2 else -1
        if position < 0:
            raise ValueError("Invalid seek")
        self.position = position
        return position

    def block(self, index):
        if index in self.cache:
            return self.cache[index]
        start = index * self.block_size
        end = min(start + self.block_size, self.size) - 1
        length = end - start + 1
        remaining = self.deadline - time.monotonic()
        if length <= 0 or self.downloaded + length > self.max_bytes or remaining <= 0:
            raise OSError("Remote sample budget exceeded")
        headers = {"Range": f"bytes={start}-{end}", "Accept-Encoding": "identity"}
        if self.etag:
            headers["If-Match"] = self.etag
        request = urllib.request.Request(self.url, headers=headers)
        with urllib.request.urlopen(request, timeout=min(20, remaining)) as response:
            if response.geturl() != self.url or response.status != 206:
                raise OSError("Source must return byte ranges without redirecting")
            if response.headers.get("Content-Range") != f"bytes {start}-{end}/{self.size}":
                raise OSError("Unexpected source range or size")
            etag = response.headers.get("ETag")
            if not etag or etag.startswith("W/") or (self.etag and etag != self.etag):
                raise OSError("Missing or changed strong source ETag")
            chunk = response.read(length + 1)
            if len(chunk) != length:
                raise OSError("Incomplete source range")
            if time.monotonic() > self.deadline:
                raise OSError("Remote sample time budget exceeded")
        self.etag = etag
        self.downloaded += length
        self.receipts.append({"start": start, "end": end, "sha256": hashlib.sha256(chunk).hexdigest()})
        self.cache[index] = chunk
        return chunk

    def read(self, size=-1):
        size = min(self.size - self.position, size if size >= 0 else self.size)
        if size <= 0:
            return b""
        chunks = []
        remaining = size
        while remaining:
            index, offset = divmod(self.position, self.block_size)
            chunk = self.block(index)[offset:offset + remaining]
            chunks.append(chunk)
            self.position += len(chunk)
            remaining -= len(chunk)
        return b"".join(chunks)

    def readinto(self, buffer):
        data = self.read(len(buffer))
        buffer[:len(data)] = data
        return len(data)
