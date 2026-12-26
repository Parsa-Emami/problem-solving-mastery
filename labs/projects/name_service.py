"""A fixed, private .test zone. No recursive lookup or configurable destination."""
from contextlib import contextmanager
import json
import socket
from socketserver import BaseRequestHandler, UDPServer
import struct
from threading import Thread

HEADER = struct.Struct('!HHHHHH')
RR = struct.Struct('!HHIH')
ZONE = b'\x04demo\x04test\x00'
NAME = b'\x04book'+ZONE
QUESTION = NAME+struct.pack('!HH',1,1)
DATA = socket.inet_aton('192.0.2.17')


class Authority(BaseRequestHandler):
    def handle(self):
        packet, sock = self.request
        if len(packet)!=HEADER.size+len(QUESTION) or packet[HEADER.size:]!=QUESTION:
            return
        key = HEADER.unpack_from(packet)[0]
        server = self.server
        server.hits += 1
        if server.published:
            answer = NAME+RR.pack(1,1,30,4)+DATA
            header = HEADER.pack(key,0x8400,1,1,0,0)
        else:
            data = b'\x02ns'+ZONE+b'\x04host'+ZONE+struct.pack('!IIIII',7,300,60,86400,server.minimum)
            answer = ZONE+RR.pack(6,1,min(server.ttl,server.minimum),len(data))+data
            header = HEADER.pack(key,0x8403,1,0,1,0)
        sock.sendto(header+QUESTION+answer,self.client_address)


@contextmanager
def authority(ttl=600,minimum=180):
    with UDPServer(('127.0.0.1',0),Authority) as service:
        service.hits, service.published = 0, False
        service.ttl, service.minimum = ttl, minimum
        thread = Thread(target=service.serve_forever,args=(.02,),daemon=True)
        thread.start()
        try:
            yield service
        finally:
            service.shutdown()
            thread.join(2)


class Resolver:
    # Single name, single query type. Only the negative cache is in scope.
    def __init__(self, service):
        self.port = service.server_address[1]
        self.until, self.sequence, self.last = 0, 0, -1

    def ask(self, second):
        if second < self.last:
            raise ValueError('clock moved backwards')
        self.last = second
        if second < self.until:
            return 'NXDOMAIN',self.until-second,'cache'
        self.sequence += 1
        packet = HEADER.pack(self.sequence,0,1,0,0,0)+QUESTION
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as client:
            client.settimeout(2)
            client.connect(('127.0.0.1',self.port))
            client.send(packet)
            reply = client.recv(512)
        if len(reply)<len(packet) or reply[HEADER.size:len(packet)]!=QUESTION:
            raise ValueError('bad question')
        key,flags,q,a,n,x = HEADER.unpack_from(reply)
        if key!=self.sequence or q!=1 or x or (flags,a,n) not in [(0x8403,0,1),(0x8400,1,0)]:
            raise ValueError('unexpected answer')
        owner = NAME if a else ZONE
        pos = len(packet)+len(owner)
        if reply[len(packet):pos]!=owner:
            raise ValueError('different zone')
        kind, family, ttl, size = RR.unpack_from(reply,pos)
        data = reply[pos+RR.size:]
        if family!=1 or size!=len(data):
            raise ValueError('bad data')
        if a and kind==1 and size==4:
            return socket.inet_ntoa(data),ttl,'authority'
        if n and kind==6 and size>=20:
            minimum, = struct.unpack('!I',data[-4:])
            lifetime = min(ttl,minimum)
            self.until = second+lifetime
            return 'NXDOMAIN',lifetime,'authority'
        raise ValueError('unsupported response')


if __name__=='__main__':
    with authority() as service:
        a, b = Resolver(service), Resolver(service)
        data = [a.ask(0)]
        service.published = True
        data.extend([a.ask(45),b.ask(45),a.ask(179),a.ask(180)])
        print(json.dumps({'observations':data,'udp_questions':service.hits},indent=2))
