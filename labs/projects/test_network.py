import unittest
from name_service import authority, Resolver


class LocalDNS(unittest.TestCase):
    def test_network__two_independent_caches_share_udp_authority(self):
        with authority() as server:
            a, b = Resolver(server), Resolver(server)
            self.assertEqual(a.ask(0), ('NXDOMAIN',180,'authority'))
            server.published = True
            self.assertEqual(a.ask(45), ('NXDOMAIN',135,'cache'))
            self.assertEqual(b.ask(45), ('192.0.2.17',30,'authority'))
            self.assertEqual(a.ask(179), ('NXDOMAIN',1,'cache'))
            self.assertEqual(server.hits,2)
            self.assertEqual(a.ask(180), ('192.0.2.17',30,'authority'))
            self.assertEqual(server.hits,3)

    def test_network__short_soa_and_refresh_before_creation(self):
        with authority(ttl=30) as server:
            a, b = Resolver(server), Resolver(server)
            self.assertEqual(a.ask(0), b.ask(0))
            self.assertEqual(b.ask(35),('NXDOMAIN',30,'authority'))
            server.published = True
            self.assertEqual(a.ask(45)[0],'192.0.2.17')
            self.assertEqual(b.ask(45),('NXDOMAIN',20,'cache'))
            self.assertEqual(b.ask(65)[0],'192.0.2.17')
            self.assertEqual(server.hits,5)
            with self.assertRaises(ValueError):
                b.ask(60)
