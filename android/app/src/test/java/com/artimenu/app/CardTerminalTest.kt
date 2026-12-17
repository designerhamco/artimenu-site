package com.artimenu.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CardTerminalTest {
    private val config = CardTerminalConfig(CardTerminals.KIS, "1234567", testMode = true)

    @Test
    fun vatIsTheTaxInsideTheAmount() {
        assertEquals(1364L, CardRequest.vatOf(15000))
        assertEquals(0L, CardRequest.vatOf(0))
    }

    @Test
    fun approvalQueryUsesKisFieldNames() {
        val query = CardRequest.approvalQuery(15000, config)
        assertEquals(
            "inTestMode=Y&inFullScreenMode=N&inTranCode=D1&inResultType=0&inCatId=1234567&inTotAmt=15000&inVatAmt=1364&inSvcAmt=0&inInstallment=00",
            query,
        )
        assertEquals(
            "intent://start?a=1#Intent;scheme=kisagent;action=kr.co.kisvan.andagent.inapp;package=kr.co.kisvan.andagent;end",
            CardRequest.intentUri(CardTerminals.KIS, "a=1"),
        )
    }

    @Test
    fun installmentMonthsGoIntoTheApprovalRequest() {
        assertTrue(CardRequest.approvalQuery(60000, config, 3).endsWith("&inInstallment=03"))
        assertTrue(CardRequest.approvalQuery(600000, config, 12).endsWith("&inInstallment=12"))
        assertTrue(CardRequest.isValidInstallment(0, 1000))
        assertTrue(CardRequest.isValidInstallment(2, 50000))
        assertFalse(CardRequest.isValidInstallment(3, 49999))
        assertFalse(CardRequest.isValidInstallment(1, 60000))
        assertFalse(CardRequest.isValidInstallment(13, 600000))
    }

    @Test
    fun approvedOnlyWithCode0000AndApprovalNumber() {
        val approved = CardResult.from(mapOf("outReplyCode" to "0000", "outReplyMsg1" to "승인", "outAuthNo" to "12345678", "outTotAmt" to "15000", "outIssuerName" to "신한카드"))
        assertTrue(approved.ok)
        assertEquals("12345678", approved.approvalNo)
        assertEquals(15000L, approved.amount)
        assertEquals("신한카드", approved.cardName)

        assertFalse(CardResult.from(mapOf("outReplyCode" to "0000", "outAuthNo" to " ")).ok)
        val declined = CardResult.from(mapOf("outReplyCode" to "77ED", "outReplyMsg1" to "한도초과"))
        assertFalse(declined.ok)
        assertEquals("한도초과", declined.message)
    }

    @Test
    fun readsAnswersPackedInOneValue() {
        assertEquals("0000", CardResult.parseBundle("outReplyCode=0000&outAuthNo=1&other=x")["outReplyCode"])
        assertEquals("1", CardResult.parseBundle("{\"outReplyCode\":\"0000\",\"outAuthNo\":\"1\"}")["outAuthNo"])
        assertTrue(CardResult.parseBundle("hello").isEmpty())
    }

    @Test
    fun cancelQueryUsesD2WithTheOriginalApproval() {
        assertEquals(
            "inTestMode=Y&inFullScreenMode=N&inTranCode=D2&inResultType=0&inCatId=1234567&inTotAmt=15000&inVatAmt=1364&inSvcAmt=0&inInstallment=00&inOrgAuthNo=12345678&inOrgAuthDate=261217",
            CardRequest.cancelQuery(15000, config, " 12345678 ", "20261217"),
        )
        assertEquals("261217", CardRequest.cancelDate("261217"))
        assertEquals(null, CardRequest.cancelQuery(15000, config, "", "20261217"))
        assertEquals(null, CardRequest.cancelQuery(15000, config, "12&34", "20261217"))
        assertEquals(null, CardRequest.cancelQuery(15000, config, "12345678", "1217"))
    }
}
